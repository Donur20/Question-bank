import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BookmarkButton } from "@/components/questions/BookmarkButton";
import { DeleteQuestionButton } from "@/components/questions/DeleteQuestionButton";
import { QuestionPager } from "@/components/questions/QuestionPager";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  getQuestionDetail,
  getQuestionNeighbors,
  type QuestionFilters,
} from "@/lib/questions/queries";
import { DIFFICULTY_LABELS } from "@/lib/questions/types";

export const metadata: Metadata = {
  title: "문제 상세",
};

type QuestionDetailSearchParams = {
  q?: string;
  subject?: string;
  chapter?: string;
  difficulty?: string;
  from?: string;
};

export default function QuestionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<QuestionDetailSearchParams>;
}) {
  return (
    <Suspense fallback={<DetailFallback />}>
      <QuestionDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function readListFilters(
  params: QuestionDetailSearchParams,
): QuestionFilters | null {
  if (params.from !== "list") {
    return null;
  }

  return {
    q: params.q?.trim() ?? "",
    subjectId: params.subject ?? "",
    chapterId: params.chapter ?? "",
    difficulty: params.difficulty ?? "",
    page: 1,
  };
}

function detailHref(questionId: string, params: QuestionDetailSearchParams) {
  const query = new URLSearchParams();

  if (params.from === "list") {
    query.set("from", "list");
    if (params.q?.trim()) query.set("q", params.q.trim());
    if (params.subject) query.set("subject", params.subject);
    if (params.chapter) query.set("chapter", params.chapter);
    if (params.difficulty) query.set("difficulty", params.difficulty);
  }

  const search = query.toString();
  return search ? `/questions/${questionId}?${search}` : `/questions/${questionId}`;
}

function listHref(params: QuestionDetailSearchParams) {
  if (params.from !== "list") {
    return "/questions";
  }

  const query = new URLSearchParams();
  if (params.q?.trim()) query.set("q", params.q.trim());
  if (params.subject) query.set("subject", params.subject);
  if (params.chapter) query.set("chapter", params.chapter);
  if (params.difficulty) query.set("difficulty", params.difficulty);
  const search = query.toString();
  return search ? `/questions?${search}` : "/questions";
}

async function QuestionDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<QuestionDetailSearchParams>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const question = await getQuestionDetail(id);

  if (!question) {
    notFound();
  }

  const neighbors = await getQuestionNeighbors(
    question,
    readListFilters(query),
  );
  const previousHref = neighbors.previousId
    ? detailHref(neighbors.previousId, query)
    : null;
  const nextHref = neighbors.nextId ? detailHref(neighbors.nextId, query) : null;
  const currentHref = detailHref(question.id, query);

  return (
    <>
      <PageHeader
        title="문제 상세"
        description={`${question.subject_name}${
          question.chapter_name ? ` · ${question.chapter_name}` : ""
        } · ${DIFFICULTY_LABELS[question.difficulty]}`}
      />
      <div className="mb-4">
        <QuestionPager
          previousHref={previousHref}
          nextHref={nextHref}
          position={neighbors.position}
          total={neighbors.total}
        />
      </div>
      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        {question.question_number ? (
          <p className="text-xs font-medium text-slate-500">
            {question.question_number}번
          </p>
        ) : null}
        <p className="mt-2 text-base leading-7 text-navy-950">
          {question.question_text}
        </p>
        <ol className="mt-5 space-y-2">
          {question.options.map((option) => {
            const correct = option.number === question.correct_answer;

            return (
              <li
                key={option.number}
                className={`rounded-lg border px-3 py-2 text-sm ${
                  correct
                    ? "border-blue-200 bg-blue-50 text-blue-900"
                    : "border-slate-200 text-slate-700"
                }`}
              >
                {option.number}. {option.text}
                {correct ? " · 정답" : ""}
              </li>
            );
          })}
        </ol>
        <div className="mt-5 rounded-lg bg-slate-50 px-4 py-3">
          <h2 className="text-sm font-semibold text-navy-950">해설</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {question.explanation || "등록된 해설이 없습니다."}
          </p>
        </div>
        {question.source_name || question.source_page ? (
          <p className="mt-4 text-xs text-slate-500">
            출처: {question.source_name ?? "미기재"}
            {question.source_page ? ` · ${question.source_page}쪽` : ""}
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href={`/questions/${question.id}/edit`}
            className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700"
          >
            수정
          </Link>
          <BookmarkButton
            questionId={question.id}
            bookmarked={question.bookmarked}
            nextPath={currentHref}
          />
          <DeleteQuestionButton questionId={question.id} />
          <Link
            href={listHref(query)}
            className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700"
          >
            목록
          </Link>
        </div>
      </article>
      <div className="mt-4">
        <QuestionPager
          previousHref={previousHref}
          nextHref={nextHref}
          position={neighbors.position}
          total={neighbors.total}
        />
      </div>
    </>
  );
}

function DetailFallback() {
  return (
    <div className="h-80 rounded-xl border border-slate-200 bg-white" />
  );
}
