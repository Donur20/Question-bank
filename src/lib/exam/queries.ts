import { requireUser } from "@/lib/questions/queries";
import { isUuid, parseOptions } from "@/lib/questions/parse";
import { compareSubjectName } from "@/lib/questions/subjects";
import type { QuestionOption } from "@/lib/questions/types";
import type {
  ExamChapterChoice,
  ExamQuestionView,
  ExamResultView,
  ExamSessionView,
  ExamSubjectChoice,
} from "@/lib/exam/types";

type SessionRow = {
  id: string;
  subject_id: string | null;
  total_questions: number;
  correct_count: number;
  score: number | string | null;
  time_limit_seconds: number | null;
  status: "in_progress" | "completed" | "abandoned";
  started_at: string;
};

type ItemRow = {
  question_id: string;
  position: number;
  option_order: number[] | null;
};

export function examEndsAt(startedAt: string, timeLimitSeconds: number | null) {
  if (!timeLimitSeconds) {
    return null;
  }

  return new Date(new Date(startedAt).getTime() + timeLimitSeconds * 1000).toISOString();
}

export function isExamExpired(startedAt: string, timeLimitSeconds: number | null) {
  const endsAt = examEndsAt(startedAt, timeLimitSeconds);
  return endsAt !== null && Date.now() >= new Date(endsAt).getTime();
}

export async function getExamSetup() {
  const auth = await requireUser();

  if (!auth) {
    return {
      subjects: [] as ExamSubjectChoice[],
      chapters: [] as ExamChapterChoice[],
      totalQuestions: 0,
      activeSessionId: null as string | null,
    };
  }

  const [{ data: subjects }, { data: chapters }, { data: questions }, { data: active }] =
    await Promise.all([
      auth.supabase.from("subjects").select("id, name"),
      auth.supabase
        .from("chapters")
        .select("id, subject_id, name, order_number")
        .order("order_number"),
      auth.supabase
        .from("exam_questions")
        .select("id, subject_id, chapter_id")
        .eq("user_id", auth.userId),
      auth.supabase
        .from("exam_sessions")
        .select("id")
        .eq("user_id", auth.userId)
        .eq("status", "in_progress")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  const subjectCounts = new Map<string, number>();
  const chapterCounts = new Map<string, number>();
  for (const question of questions ?? []) {
    subjectCounts.set(
      question.subject_id,
      (subjectCounts.get(question.subject_id) ?? 0) + 1,
    );
    if (question.chapter_id) {
      chapterCounts.set(
        question.chapter_id,
        (chapterCounts.get(question.chapter_id) ?? 0) + 1,
      );
    }
  }

  const orderedSubjects = [...(subjects ?? [])].sort((left, right) =>
    compareSubjectName(left.name, right.name),
  );
  const subjectRank = new Map(
    orderedSubjects.map((subject, index) => [subject.id, index]),
  );

  return {
    subjects: orderedSubjects.map((subject) => ({
      id: subject.id,
      name: subject.name,
      questionCount: subjectCounts.get(subject.id) ?? 0,
    })),
    chapters: [...(chapters ?? [])]
      .sort((left, right) => {
        const subjectOrder =
          (subjectRank.get(left.subject_id) ?? orderedSubjects.length) -
          (subjectRank.get(right.subject_id) ?? orderedSubjects.length);
        if (subjectOrder !== 0) {
          return subjectOrder;
        }
        return left.order_number - right.order_number;
      })
      .map((chapter) => ({
        id: chapter.id,
        subjectId: chapter.subject_id,
        name: chapter.name,
        questionCount: chapterCounts.get(chapter.id) ?? 0,
      })),
    totalQuestions: questions?.length ?? 0,
    activeSessionId: active?.id ?? null,
  };
}

export async function getLatestExamScore() {
  const auth = await requireUser();

  if (!auth) {
    return null;
  }

  const { data } = await auth.supabase
    .from("exam_sessions")
    .select("score, correct_count, total_questions")
    .eq("user_id", auth.userId)
    .eq("status", "completed")
    .order("completed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data || data.score === null) {
    return null;
  }

  return {
    score: Number(data.score),
    correctCount: data.correct_count,
    totalQuestions: data.total_questions,
  };
}

async function readExamScope(
  supabase: NonNullable<Awaited<ReturnType<typeof requireUser>>>["supabase"],
  subjectId: string | null,
  chapterIds: Array<string | null>,
) {
  const subjectName = subjectId
    ? (
        await supabase.from("subjects").select("name").eq("id", subjectId).maybeSingle()
      ).data?.name ?? "전체 과목"
    : "전체 과목";
  const uniqueChapterIds = [...new Set(chapterIds.filter((id): id is string => Boolean(id)))];

  if (uniqueChapterIds.length !== 1) {
    return { subjectName, chapterName: "전체 단원" };
  }

  const { data: chapter } = await supabase
    .from("chapters")
    .select("name")
    .eq("id", uniqueChapterIds[0])
    .maybeSingle();

  return {
    subjectName,
    chapterName: chapter?.name ?? "전체 단원",
  };
}

function orderOptions(options: QuestionOption[], optionOrder: number[] | null) {
  if (!optionOrder || optionOrder.length === 0) {
    return options;
  }

  const byNumber = new Map(options.map((option) => [option.number, option]));
  const ordered = optionOrder
    .map((number) => byNumber.get(number))
    .filter((option): option is QuestionOption => Boolean(option));

  return ordered.length === options.length ? ordered : options;
}

export async function getExamSession(sessionId: string): Promise<ExamSessionView | null> {
  const auth = await requireUser();

  if (!auth || !isUuid(sessionId)) {
    return null;
  }

  const { data: session } = await auth.supabase
    .from("exam_sessions")
    .select(
      "id, subject_id, total_questions, correct_count, score, time_limit_seconds, status, started_at",
    )
    .eq("id", sessionId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!session || session.status !== "in_progress") {
    return null;
  }

  const row = session as SessionRow;
  const [{ data: items }, { data: answers }] = await Promise.all([
    auth.supabase
      .from("exam_session_items")
      .select("question_id, position, option_order")
      .eq("session_id", sessionId)
      .eq("user_id", auth.userId)
      .order("position"),
    auth.supabase
      .from("user_answers")
      .select("question_id, selected_answer")
      .eq("session_id", sessionId)
      .eq("user_id", auth.userId),
  ]);

  const itemRows = (items ?? []) as ItemRow[];
  const questionIds = itemRows.map((item) => item.question_id);

  if (questionIds.length === 0) {
    return null;
  }

  const { data: questions } = await auth.supabase
    .from("exam_questions")
    .select("id, question_text, options, chapter_id")
    .eq("user_id", auth.userId)
    .in("id", questionIds);

  const questionMap = new Map(
    (questions ?? []).map((question) => [question.id, question]),
  );

  const views: ExamQuestionView[] = [];
  for (const item of itemRows) {
    const question = questionMap.get(item.question_id);
    if (!question) {
      continue;
    }

    views.push({
      id: question.id,
      position: item.position,
      questionText: question.question_text,
      options: orderOptions(parseOptions(question.options), item.option_order),
    });
  }

  const answerMap: Record<string, number> = {};
  for (const answer of answers ?? []) {
    if (typeof answer.selected_answer === "number") {
      answerMap[answer.question_id] = answer.selected_answer;
    }
  }

  const scope = await readExamScope(
    auth.supabase,
    row.subject_id,
    (questions ?? []).map((question) => question.chapter_id),
  );

  return {
    id: row.id,
    subjectName: `${scope.subjectName} · ${scope.chapterName}`,
    totalQuestions: row.total_questions,
    timeLimitSeconds: row.time_limit_seconds,
    startedAt: row.started_at,
    endsAt: examEndsAt(row.started_at, row.time_limit_seconds),
    questions: views,
    answers: answerMap,
  };
}

export async function getExamResult(sessionId: string): Promise<ExamResultView | null> {
  const auth = await requireUser();

  if (!auth || !isUuid(sessionId)) {
    return null;
  }

  const { data: session } = await auth.supabase
    .from("exam_sessions")
    .select(
      "id, subject_id, total_questions, correct_count, score, time_limit_seconds, status, started_at",
    )
    .eq("id", sessionId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!session || session.status !== "completed" || session.score === null) {
    return null;
  }

  const [{ data: items }, { data: answers }] = await Promise.all([
    auth.supabase
      .from("exam_session_items")
      .select("question_id, position, option_order")
      .eq("session_id", sessionId)
      .eq("user_id", auth.userId)
      .order("position"),
    auth.supabase
      .from("user_answers")
      .select("question_id, selected_answer, is_correct")
      .eq("session_id", sessionId)
      .eq("user_id", auth.userId),
  ]);

  const itemRows = (items ?? []) as ItemRow[];
  const questionIds = itemRows.map((item) => item.question_id);
  const { data: questions } = await auth.supabase
    .from("questions")
    .select("id, question_text, options, correct_answer, explanation, chapter_id")
    .eq("user_id", auth.userId)
    .in("id", questionIds);

  const questionMap = new Map((questions ?? []).map((question) => [question.id, question]));
  const answerMap = new Map(
    (answers ?? []).map((answer) => [answer.question_id, answer]),
  );

  const scope = await readExamScope(
    auth.supabase,
    session.subject_id,
    (questions ?? []).map((question) => question.chapter_id),
  );

  return {
    id: session.id,
    subjectName: scope.subjectName,
    chapterName: scope.chapterName,
    totalQuestions: session.total_questions,
    correctCount: session.correct_count,
    score: Number(session.score),
    items: itemRows.flatMap((item) => {
      const question = questionMap.get(item.question_id);
      if (!question || question.correct_answer === null) {
        return [];
      }

      const answer = answerMap.get(item.question_id);
      const selectedAnswer =
        typeof answer?.selected_answer === "number" ? answer.selected_answer : null;

      return [
        {
          questionId: question.id,
          position: item.position,
          questionText: question.question_text,
          options: orderOptions(parseOptions(question.options), item.option_order),
          selectedAnswer,
          correctAnswer: question.correct_answer,
          explanation: question.explanation,
          isCorrect: selectedAnswer === question.correct_answer,
        },
      ];
    }),
  };
}

export async function getOwnedExamSession(sessionId: string) {
  const auth = await requireUser();

  if (!auth || !isUuid(sessionId)) {
    return null;
  }

  const { data } = await auth.supabase
    .from("exam_sessions")
    .select(
      "id, subject_id, total_questions, correct_count, score, time_limit_seconds, status, started_at",
    )
    .eq("id", sessionId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!data) {
    return null;
  }

  return { auth, session: data as SessionRow };
}
