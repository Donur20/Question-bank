import { getAuthClaims } from "@/lib/supabase/auth";
import {
  escapeIlike,
  asDifficulty,
  isDifficulty,
  isUuid,
  parseOptions,
  readJoinedName,
} from "@/lib/questions/parse";
import { compareSubjectName } from "@/lib/questions/subjects";
import {
  PAGE_SIZE,
  type ChapterOption,
  type QuestionDetail,
  type QuestionListItem,
  type SubjectOption,
} from "@/lib/questions/types";

export type QuestionFilters = {
  q: string;
  subjectId: string;
  chapterId: string;
  difficulty: string;
  page: number;
};

export async function requireUser() {
  const { supabase, claims } = await getAuthClaims();
  const userId = claims?.sub;

  if (!userId) {
    return null;
  }

  return { supabase, userId };
}

export async function getCatalog() {
  const auth = await requireUser();

  if (!auth) {
    return { subjects: [] as SubjectOption[], chapters: [] as ChapterOption[] };
  }

  const [{ data: subjects }, { data: chapters }] = await Promise.all([
    auth.supabase.from("subjects").select("id, name"),
    auth.supabase
      .from("chapters")
      .select("id, subject_id, name")
      .order("order_number"),
  ]);

  return {
    subjects: [...(subjects ?? [])].sort((left, right) =>
      compareSubjectName(left.name, right.name),
    ),
    chapters: chapters ?? [],
  };
}

export async function getQuestionList(filters: QuestionFilters) {
  const auth = await requireUser();

  if (!auth) {
    return { items: [] as QuestionListItem[], total: 0 };
  }

  const page = Math.max(1, filters.page);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = auth.supabase
    .from("questions")
    .select(
      "id, question_text, question_number, difficulty, created_at, subjects(name), chapters(name)",
      { count: "exact" },
    )
    .eq("user_id", auth.userId)
    .eq("review_status", "approved")
    .order("created_at", { ascending: false })
    .range(from, to);

  if (filters.q) {
    query = query.ilike("question_text", `%${escapeIlike(filters.q)}%`);
  }

  if (filters.subjectId && isUuid(filters.subjectId)) {
    query = query.eq("subject_id", filters.subjectId);
  }

  if (filters.chapterId && isUuid(filters.chapterId)) {
    query = query.eq("chapter_id", filters.chapterId);
  }

  if (filters.difficulty && isDifficulty(filters.difficulty)) {
    query = query.eq("difficulty", filters.difficulty);
  }

  const { data, count, error } = await query;

  if (error) {
    throw new Error("문제 목록을 불러오지 못했습니다.");
  }

  const ids = (data ?? []).map((row) => row.id);
  const bookmarkedIds = await getBookmarkedIds(auth.supabase, auth.userId, ids);

  return {
    total: count ?? 0,
    items: (data ?? []).map((row) => ({
      id: row.id,
      question_text: row.question_text,
      question_number: row.question_number,
      difficulty: asDifficulty(row.difficulty),
      created_at: row.created_at,
      subject_name: readJoinedName(row.subjects) ?? "과목 없음",
      chapter_name: readJoinedName(row.chapters),
      bookmarked: bookmarkedIds.has(row.id),
    })),
  };
}

export type QuestionNeighbors = {
  previousId: string | null;
  nextId: string | null;
  position: number;
  total: number;
};

export async function getQuestionNeighbors(
  question: QuestionDetail,
  filters: QuestionFilters | null,
): Promise<QuestionNeighbors> {
  const auth = await requireUser();

  if (!auth) {
    return { previousId: null, nextId: null, position: 0, total: 0 };
  }

  let query = auth.supabase
    .from("questions")
    .select("id, question_number, created_at")
    .eq("user_id", auth.userId)
    .eq("review_status", "approved");

  if (filters) {
    if (filters.q) {
      query = query.ilike("question_text", `%${escapeIlike(filters.q)}%`);
    }

    if (filters.subjectId && isUuid(filters.subjectId)) {
      query = query.eq("subject_id", filters.subjectId);
    }

    if (filters.chapterId && isUuid(filters.chapterId)) {
      query = query.eq("chapter_id", filters.chapterId);
    }

    if (filters.difficulty && isDifficulty(filters.difficulty)) {
      query = query.eq("difficulty", filters.difficulty);
    }

    query = query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
  } else {
    query = query.eq("subject_id", question.subject_id);

    if (question.chapter_id) {
      query = query.eq("chapter_id", question.chapter_id);
    } else {
      query = query.is("chapter_id", null);
    }

    query = query
      .order("question_number", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });
  }

  const { data, error } = await query;

  if (error || !data) {
    return { previousId: null, nextId: null, position: 0, total: 0 };
  }

  const index = data.findIndex((row) => row.id === question.id);

  if (index < 0) {
    return { previousId: null, nextId: null, position: 0, total: data.length };
  }

  return {
    previousId: data[index - 1]?.id ?? null,
    nextId: data[index + 1]?.id ?? null,
    position: index + 1,
    total: data.length,
  };
}

export async function getQuestionDetail(questionId: string) {
  const auth = await requireUser();

  if (!auth || !isUuid(questionId)) {
    return null;
  }

  const { data, error } = await auth.supabase
    .from("questions")
    .select(
      "id, subject_id, chapter_id, question_number, question_text, options, correct_answer, explanation, difficulty, source_name, source_page, created_at, updated_at, subjects(name), chapters(name)",
    )
    .eq("id", questionId)
    .eq("user_id", auth.userId)
    .eq("review_status", "approved")
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  const bookmarkedIds = await getBookmarkedIds(auth.supabase, auth.userId, [
    data.id,
  ]);

  const detail: QuestionDetail = {
    id: data.id,
    subject_id: data.subject_id,
    chapter_id: data.chapter_id,
    question_number: data.question_number,
    question_text: data.question_text,
    options: parseOptions(data.options),
    correct_answer: data.correct_answer,
    explanation: data.explanation,
    difficulty: asDifficulty(data.difficulty),
    source_name: data.source_name,
    source_page: data.source_page,
    created_at: data.created_at,
    updated_at: data.updated_at,
    subject_name: readJoinedName(data.subjects) ?? "과목 없음",
    chapter_name: readJoinedName(data.chapters),
    bookmarked: bookmarkedIds.has(data.id),
  };

  return detail;
}

export async function getApprovedQuestionCount() {
  const auth = await requireUser();

  if (!auth) {
    return 0;
  }

  const { count } = await auth.supabase
    .from("questions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", auth.userId)
    .eq("review_status", "approved");

  return count ?? 0;
}

export async function getRecentQuestions(limit = 5) {
  const auth = await requireUser();

  if (!auth) {
    return [] as QuestionListItem[];
  }

  const { data } = await auth.supabase
    .from("questions")
    .select(
      "id, question_text, question_number, difficulty, created_at, subjects(name), chapters(name)",
    )
    .eq("user_id", auth.userId)
    .eq("review_status", "approved")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []).map((row) => ({
    id: row.id,
    question_text: row.question_text,
    question_number: row.question_number,
    difficulty: asDifficulty(row.difficulty),
    created_at: row.created_at,
    subject_name: readJoinedName(row.subjects) ?? "과목 없음",
    chapter_name: readJoinedName(row.chapters),
    bookmarked: false,
  }));
}

async function getBookmarkedIds(
  supabase: Awaited<ReturnType<typeof getAuthClaims>>["supabase"],
  userId: string,
  questionIds: string[],
) {
  if (questionIds.length === 0) {
    return new Set<string>();
  }

  const { data } = await supabase
    .from("bookmarks")
    .select("question_id")
    .eq("user_id", userId)
    .in("question_id", questionIds);

  return new Set((data ?? []).map((row) => row.question_id));
}
