import "server-only";

import { getOwnedExamSession, isExamExpired } from "@/lib/exam/queries";

export async function completeExamSession(sessionId: string) {
  const owned = await getOwnedExamSession(sessionId);

  if (!owned) {
    return { error: "시험을 찾을 수 없습니다." } as const;
  }

  const { auth, session } = owned;

  if (session.status === "completed") {
    return { sessionId: session.id } as const;
  }

  if (session.status !== "in_progress") {
    return { error: "진행 중인 시험이 아닙니다." } as const;
  }

  const { data: items, error: itemError } = await auth.supabase
    .from("exam_session_items")
    .select("question_id")
    .eq("session_id", session.id)
    .eq("user_id", auth.userId);

  if (itemError || !items || items.length === 0) {
    return { error: "시험 문제를 불러오지 못했습니다." } as const;
  }

  const questionIds = items.map((item) => item.question_id);
  const [{ data: questions, error: questionError }, { data: answers, error: answerError }] =
    await Promise.all([
      auth.supabase
        .from("questions")
        .select("id, correct_answer")
        .eq("user_id", auth.userId)
        .in("id", questionIds),
      auth.supabase
        .from("user_answers")
        .select("id, question_id, selected_answer")
        .eq("session_id", session.id)
        .eq("user_id", auth.userId),
    ]);

  if (questionError || answerError || !questions) {
    return { error: "채점할 답안을 불러오지 못했습니다." } as const;
  }

  const correctByQuestion = new Map(
    questions.map((question) => [question.id, question.correct_answer]),
  );
  const answerByQuestion = new Map(
    (answers ?? []).map((answer) => [answer.question_id, answer]),
  );

  let correctCount = 0;

  for (const questionId of questionIds) {
    const correctAnswer = correctByQuestion.get(questionId);
    const answer = answerByQuestion.get(questionId);
    const selected =
      typeof answer?.selected_answer === "number" ? answer.selected_answer : null;
    const isCorrect =
      typeof correctAnswer === "number" && selected === correctAnswer;

    if (isCorrect) {
      correctCount += 1;
    }

    if (answer) {
      const { error } = await auth.supabase
        .from("user_answers")
        .update({ is_correct: isCorrect })
        .eq("id", answer.id)
        .eq("user_id", auth.userId);

      if (error) {
        return { error: "답안을 채점하지 못했습니다." } as const;
      }
    } else {
      const { error } = await auth.supabase.from("user_answers").insert({
        user_id: auth.userId,
        session_id: session.id,
        question_id: questionId,
        selected_answer: null,
        is_correct: false,
        mode: "exam",
      });

      if (error) {
        return { error: "빈 답안을 저장하지 못했습니다." } as const;
      }
    }
  }

  const score = Math.round((correctCount / session.total_questions) * 10000) / 100;
  const { error: sessionError } = await auth.supabase
    .from("exam_sessions")
    .update({
      correct_count: correctCount,
      score,
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", session.id)
    .eq("user_id", auth.userId)
    .eq("status", "in_progress");

  if (sessionError) {
    return { error: "시험 결과를 저장하지 못했습니다." } as const;
  }

  return { sessionId: session.id } as const;
}

export async function completeExamIfExpired(sessionId: string) {
  const owned = await getOwnedExamSession(sessionId);

  if (!owned || owned.session.status !== "in_progress") {
    return null;
  }

  if (!isExamExpired(owned.session.started_at, owned.session.time_limit_seconds)) {
    return null;
  }

  return completeExamSession(sessionId);
}
