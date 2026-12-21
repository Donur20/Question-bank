"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isDifficulty, isUuid } from "@/lib/questions/parse";
import { requireUser } from "@/lib/questions/queries";
import type { QuestionFormState, QuestionOption } from "@/lib/questions/types";

function readField(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function readOptions(formData: FormData): QuestionOption[] {
  return [1, 2, 3, 4, 5]
    .map((number) => ({
      number,
      text: readField(formData, `option${number}`),
    }))
    .filter((option) => option.text.length > 0);
}

async function readQuestionInput(formData: FormData) {
  const subjectId = readField(formData, "subjectId");
  const chapterId = readField(formData, "chapterId");
  const questionText = readField(formData, "questionText");
  const explanation = readField(formData, "explanation");
  const difficulty = readField(formData, "difficulty") || "medium";
  const sourceName = readField(formData, "sourceName");
  const sourcePageRaw = readField(formData, "sourcePage");
  const questionNumberRaw = readField(formData, "questionNumber");
  const correctAnswer = Number(readField(formData, "correctAnswer"));
  const options = readOptions(formData);

  if (!isUuid(subjectId)) {
    return { error: "과목을 선택해 주세요." } as const;
  }

  if (chapterId && !isUuid(chapterId)) {
    return { error: "단원을 다시 선택해 주세요." } as const;
  }

  if (questionText.length < 5) {
    return { error: "문제 내용을 5자 이상 입력해 주세요." } as const;
  }

  if (questionText.length > 4000) {
    return { error: "문제 내용은 4000자까지 입력할 수 있습니다." } as const;
  }

  if (options.length < 4) {
    return { error: "보기는 4개 이상 입력해 주세요." } as const;
  }

  if (
    !Number.isInteger(correctAnswer) ||
    !options.some((option) => option.number === correctAnswer)
  ) {
    return { error: "정답 번호를 선택해 주세요." } as const;
  }

  if (!isDifficulty(difficulty)) {
    return { error: "난이도를 선택해 주세요." } as const;
  }

  const questionNumber = questionNumberRaw ? Number(questionNumberRaw) : null;
  if (
    questionNumber !== null &&
    (!Number.isInteger(questionNumber) || questionNumber < 1)
  ) {
    return { error: "문제 번호는 1 이상의 숫자여야 합니다." } as const;
  }

  const sourcePage = sourcePageRaw ? Number(sourcePageRaw) : null;
  if (sourcePage !== null && (!Number.isInteger(sourcePage) || sourcePage < 1)) {
    return { error: "출처 페이지는 1 이상의 숫자여야 합니다." } as const;
  }

  return {
    subjectId,
    chapterId: chapterId || null,
    questionText,
    explanation: explanation || null,
    difficulty,
    sourceName: sourceName || null,
    sourcePage,
    questionNumber,
    correctAnswer,
    options,
  } as const;
}

async function assertChapterBelongsToSubject(
  supabase: NonNullable<Awaited<ReturnType<typeof requireUser>>>["supabase"],
  subjectId: string,
  chapterId: string | null,
) {
  if (!chapterId) {
    return true;
  }

  const { data } = await supabase
    .from("chapters")
    .select("id")
    .eq("id", chapterId)
    .eq("subject_id", subjectId)
    .maybeSingle();

  return Boolean(data);
}

export async function createQuestion(
  _prevState: QuestionFormState,
  formData: FormData,
): Promise<QuestionFormState> {
  const auth = await requireUser();

  if (!auth) {
    redirect("/login");
  }

  const input = await readQuestionInput(formData);

  if ("error" in input) {
    return input;
  }

  const chapterOk = await assertChapterBelongsToSubject(
    auth.supabase,
    input.subjectId,
    input.chapterId,
  );

  if (!chapterOk) {
    return { error: "선택한 단원이 과목과 맞지 않습니다." };
  }

  const { data, error } = await auth.supabase
    .from("questions")
    .insert({
      user_id: auth.userId,
      subject_id: input.subjectId,
      chapter_id: input.chapterId,
      question_number: input.questionNumber,
      question_text: input.questionText,
      options: input.options,
      correct_answer: input.correctAnswer,
      explanation: input.explanation,
      difficulty: input.difficulty,
      source_name: input.sourceName,
      source_page: input.sourcePage,
      visibility: "private",
      review_status: "approved",
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: "문제를 저장하지 못했습니다." };
  }

  revalidatePath("/questions");
  revalidatePath("/");
  redirect(`/questions/${data.id}`);
}

export async function updateQuestion(
  _prevState: QuestionFormState,
  formData: FormData,
): Promise<QuestionFormState> {
  const auth = await requireUser();

  if (!auth) {
    redirect("/login");
  }

  const questionId = readField(formData, "questionId");

  if (!isUuid(questionId)) {
    return { error: "수정할 문제를 찾지 못했습니다." };
  }

  const input = await readQuestionInput(formData);

  if ("error" in input) {
    return input;
  }

  const chapterOk = await assertChapterBelongsToSubject(
    auth.supabase,
    input.subjectId,
    input.chapterId,
  );

  if (!chapterOk) {
    return { error: "선택한 단원이 과목과 맞지 않습니다." };
  }

  const { data, error } = await auth.supabase
    .from("questions")
    .update({
      subject_id: input.subjectId,
      chapter_id: input.chapterId,
      question_number: input.questionNumber,
      question_text: input.questionText,
      options: input.options,
      correct_answer: input.correctAnswer,
      explanation: input.explanation,
      difficulty: input.difficulty,
      source_name: input.sourceName,
      source_page: input.sourcePage,
    })
    .eq("id", questionId)
    .eq("user_id", auth.userId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "문제를 수정하지 못했습니다." };
  }

  revalidatePath("/questions");
  revalidatePath(`/questions/${questionId}`);
  revalidatePath("/");
  redirect(`/questions/${questionId}`);
}

export async function deleteQuestion(formData: FormData) {
  const auth = await requireUser();

  if (!auth) {
    redirect("/login");
  }

  const questionId = readField(formData, "questionId");

  if (!isUuid(questionId)) {
    redirect("/questions");
  }

  await auth.supabase
    .from("questions")
    .delete()
    .eq("id", questionId)
    .eq("user_id", auth.userId);

  revalidatePath("/questions");
  revalidatePath("/");
  redirect("/questions");
}

export async function toggleBookmark(formData: FormData) {
  const auth = await requireUser();

  if (!auth) {
    redirect("/login");
  }

  const questionId = readField(formData, "questionId");
  const nextPath = readField(formData, "next") || "/questions";

  if (!isUuid(questionId)) {
    redirect("/questions");
  }

  const { data: question } = await auth.supabase
    .from("questions")
    .select("id")
    .eq("id", questionId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!question) {
    redirect("/questions");
  }

  const { data: existing } = await auth.supabase
    .from("bookmarks")
    .select("id")
    .eq("user_id", auth.userId)
    .eq("question_id", questionId)
    .maybeSingle();

  if (existing) {
    await auth.supabase
      .from("bookmarks")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", auth.userId);
  } else {
    await auth.supabase.from("bookmarks").insert({
      user_id: auth.userId,
      question_id: questionId,
    });
  }

  revalidatePath("/questions");
  revalidatePath(`/questions/${questionId}`);
  redirect(
    nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : "/questions",
  );
}
