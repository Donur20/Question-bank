"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { completeExamSession } from "@/lib/exam/grade";
import { isExamExpired } from "@/lib/exam/queries";
import { shuffleItems } from "@/lib/exam/shuffle";
import {
  EXAM_QUESTION_COUNTS,
  EXAM_TIME_LIMITS,
  type ExamActionState,
  type ExamSetupState,
} from "@/lib/exam/types";
import { isUuid, parseOptions } from "@/lib/questions/parse";
import { requireUser } from "@/lib/questions/queries";

function readField(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

export async function startExam(
  _previous: ExamSetupState,
  formData: FormData,
): Promise<ExamSetupState> {
  const auth = await requireUser();

  if (!auth) {
    redirect("/login?next=/exam");
  }

  let subjectId = readField(formData, "subjectId");
  const chapterId = readField(formData, "chapterId");
  const countValue = readField(formData, "questionCount");
  const timeValue = readField(formData, "timeLimit");
  const shuffleOptions = formData.get("shuffleOptions") === "on";

  if (subjectId && !isUuid(subjectId)) {
    return { error: "과목을 다시 선택해 주세요." };
  }

  if (chapterId && !isUuid(chapterId)) {
    return { error: "단원을 다시 선택해 주세요." };
  }

  if (chapterId) {
    const { data: chapter, error: chapterError } = await auth.supabase
      .from("chapters")
      .select("id, subject_id")
      .eq("id", chapterId)
      .maybeSingle();

    if (chapterError || !chapter) {
      return { error: "단원을 다시 선택해 주세요." };
    }

    if (subjectId && chapter.subject_id !== subjectId) {
      return { error: "선택한 과목에 없는 단원입니다." };
    }

    subjectId = chapter.subject_id;
  }

  const useAllQuestions = countValue === "all";
  const questionCount = useAllQuestions ? null : Number(countValue);

  if (
    !useAllQuestions &&
    !EXAM_QUESTION_COUNTS.includes(questionCount as (typeof EXAM_QUESTION_COUNTS)[number])
  ) {
    return { error: "문제 수를 선택해 주세요." };
  }

  const timeLimitMinutes = timeValue === "none" ? null : Number(timeValue);
  if (
    timeLimitMinutes !== null &&
    !EXAM_TIME_LIMITS.includes(timeLimitMinutes as (typeof EXAM_TIME_LIMITS)[number])
  ) {
    return { error: "제한 시간을 선택해 주세요." };
  }

  let query = auth.supabase
    .from("exam_questions")
    .select("id, options")
    .eq("user_id", auth.userId);

  if (subjectId) {
    query = query.eq("subject_id", subjectId);
  }

  if (chapterId) {
    query = query.eq("chapter_id", chapterId);
  }

  const { data: questions, error } = await query;

  if (error || !questions) {
    return { error: "문제은행을 불러오지 못했습니다." };
  }

  if (questions.length === 0) {
    return { error: "선택한 범위에 등록된 문제가 없습니다." };
  }

  const selectedCount = useAllQuestions ? questions.length : (questionCount ?? 0);

  if (!useAllQuestions && questions.length < (questionCount ?? 0)) {
    return {
      error: `선택한 범위에는 문제가 ${questions.length}개뿐입니다. 문제 수를 줄이거나 등록된 문제 전부를 선택해 주세요.`,
    };
  }

  const selected = shuffleItems(questions).slice(0, selectedCount);
  const { data: session, error: sessionError } = await auth.supabase
    .from("exam_sessions")
    .insert({
      user_id: auth.userId,
      subject_id: subjectId || null,
      total_questions: selected.length,
      time_limit_seconds: timeLimitMinutes ? timeLimitMinutes * 60 : null,
      shuffle_options: shuffleOptions,
      status: "in_progress",
    })
    .select("id")
    .single();

  if (sessionError || !session) {
    return { error: "시험을 시작하지 못했습니다." };
  }

  const items = selected.map((question, index) => {
    const optionNumbers = parseOptions(question.options).map((option) => option.number);
    return {
      session_id: session.id,
      user_id: auth.userId,
      question_id: question.id,
      position: index + 1,
      option_order: shuffleOptions ? shuffleItems(optionNumbers) : optionNumbers,
    };
  });

  const { error: itemError } = await auth.supabase.from("exam_session_items").insert(items);

  if (itemError) {
    await auth.supabase
      .from("exam_sessions")
      .update({ status: "abandoned", completed_at: new Date().toISOString() })
      .eq("id", session.id)
      .eq("user_id", auth.userId);
    return { error: "시험 문제를 저장하지 못했습니다." };
  }

  revalidatePath("/exam");
  redirect(`/exam/${session.id}`);
}

export async function saveExamAnswer(
  sessionId: string,
  questionId: string,
  selectedAnswer: number,
): Promise<ExamActionState> {
  const auth = await requireUser();

  if (!auth) {
    return { error: "로그인이 필요합니다." };
  }

  if (!isUuid(sessionId) || !isUuid(questionId)) {
    return { error: "답안을 저장하지 못했습니다." };
  }

  if (!Number.isInteger(selectedAnswer) || selectedAnswer < 1 || selectedAnswer > 5) {
    return { error: "보기 번호가 올바르지 않습니다." };
  }

  const { data: session } = await auth.supabase
    .from("exam_sessions")
    .select("id, status, started_at, time_limit_seconds")
    .eq("id", sessionId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!session || session.status !== "in_progress") {
    return { error: "진행 중인 시험이 아닙니다." };
  }

  if (isExamExpired(session.started_at, session.time_limit_seconds)) {
    return { error: "제한 시간이 끝났습니다. 시험을 제출해 주세요." };
  }

  const { data: item } = await auth.supabase
    .from("exam_session_items")
    .select("question_id")
    .eq("session_id", sessionId)
    .eq("question_id", questionId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!item) {
    return { error: "이 시험에 없는 문제입니다." };
  }

  const { data: question } = await auth.supabase
    .from("exam_questions")
    .select("options")
    .eq("id", questionId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  const options = parseOptions(question?.options);
  if (!options.some((option) => option.number === selectedAnswer)) {
    return { error: "보기 번호가 올바르지 않습니다." };
  }

  const { data: existing } = await auth.supabase
    .from("user_answers")
    .select("id")
    .eq("session_id", sessionId)
    .eq("question_id", questionId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  const answeredAt = new Date().toISOString();
  const { error } = existing
    ? await auth.supabase
        .from("user_answers")
        .update({
          selected_answer: selectedAnswer,
          answered_at: answeredAt,
        })
        .eq("id", existing.id)
        .eq("user_id", auth.userId)
    : await auth.supabase.from("user_answers").insert({
        user_id: auth.userId,
        session_id: sessionId,
        question_id: questionId,
        selected_answer: selectedAnswer,
        is_correct: null,
        mode: "exam",
        answered_at: answeredAt,
      });

  if (error) {
    return { error: "답안을 저장하지 못했습니다." };
  }

  return {};
}

export async function submitExam(sessionId: string): Promise<ExamActionState> {
  const result = await completeExamSession(sessionId);

  if ("error" in result && result.error) {
    return { error: result.error };
  }

  revalidatePath("/");
  revalidatePath("/exam");
  redirect(`/exam/${sessionId}/result`);
}
