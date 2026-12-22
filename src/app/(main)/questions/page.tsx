import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookmarkButton } from "@/components/questions/BookmarkButton";
import { QuestionFilters } from "@/components/questions/QuestionFilters";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCatalog, getQuestionList } from "@/lib/questions/queries";
import { DIFFICULTY_LABELS, PAGE_SIZE } from "@/lib/questions/types";

export const metadata: Metadata = {
  title: "문제은행",
};

type QuestionsSearchParams = {
  q?: string;
  subject?: string;
  chapter?: string;
  difficulty?: string;
  page?: string;
};

export default function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<QuestionsSearchParams>;
}) {
  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <PageHeader
          title="문제은행"
          description="과목, 단원, 난이도로 문제를 찾고 상세 내용과 즐겨찾기를 관리합니다."
        />
        <Link
          href="/questions/new"
          className="mb-6 inline-flex h-10 items-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
        >
          문제 직접 등록
        </Link>
      </div>
      <Suspense fallback={<QuestionsFallback />}>
        <QuestionsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function QuestionsContent({
  searchParams,
}: {
  searchParams: Promise<QuestionsSearchParams>;
}) {
  const params = await searchParams;
  const filters = {
    q: params.q?.trim() ?? "",
    subjectId: params.subject ?? "",
    chapterId: params.chapter ?? "",
    difficulty: params.difficulty ?? "",
    page: Number(params.page) > 0 ? Number(params.page) : 1,
  };
  const [{ subjects, chapters }, list] = await Promise.all([
    getCatalog(),
    getQuestionList(filters),
  ]);
  const totalPages = Math.max(1, Math.ceil(list.total / PAGE_SIZE));
  const query = new URLSearchParams();

  if (filters.q) query.set("q", filters.q);
  if (filters.subjectId) query.set("subject", filters.subjectId);
  if (filters.chapterId) query.set("chapter", filters.chapterId);
  if (filters.difficulty) query.set("difficulty", filters.difficulty);

  const nextPath = query.toString()
    ? `/questions?${query.toString()}`
    : "/questions";
  const detailQuery = new URLSearchParams(query);
  detailQuery.set("from", "list");
  const detailSuffix = `?${detailQuery.toString()}`;

  return (
    <>
      <QuestionFilters
        subjects={subjects}
        chapters={chapters}
        initialQuery={filters.q}
        initialSubjectId={filters.subjectId}
        initialChapterId={filters.chapterId}
        initialDifficulty={filters.difficulty}
      />
      <p className="mt-4 text-sm text-slate-500">총 {list.total}문제</p>
      <div className="mt-3 space-y-3">
        {list.items.length === 0 ? (
          <EmptyState
            title="등록된 문제가 없습니다"
            description="문제를 직접 등록하거나, 이후 AI 검수를 마친 문제가 여기에 표시됩니다."
          />
        ) : (
          list.items.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{item.subject_name}</span>
                {item.chapter_name ? <span>· {item.chapter_name}</span> : null}
                <span>· {DIFFICULTY_LABELS[item.difficulty]}</span>
                {item.question_number ? (
                  <span>· {item.question_number}번</span>
                ) : null}
              </div>
              <Link
                href={`/questions/${item.id}${detailSuffix}`}
                className="mt-2 block text-sm font-medium leading-6 text-navy-950"
              >
                {item.question_text}
              </Link>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={`/questions/${item.id}${detailSuffix}`}
                  className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700"
                >
                  상세 보기
                </Link>
                <Link
                  href={`/questions/${item.id}/edit`}
                  className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700"
                >
                  수정
                </Link>
                <BookmarkButton
                  questionId={item.id}
                  bookmarked={item.bookmarked}
                  nextPath={nextPath}
                />
              </div>
            </article>
          ))
        )}
      </div>
      {totalPages > 1 ? (
        <div className="mt-4 flex gap-2">
          {filters.page > 1 ? (
            <Link
              href={pageHref(query, filters.page - 1)}
              className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-sm"
            >
              이전
            </Link>
          ) : null}
          <span className="inline-flex h-9 items-center text-sm text-slate-500">
            {filters.page} / {totalPages}
          </span>
          {filters.page < totalPages ? (
            <Link
              href={pageHref(query, filters.page + 1)}
              className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-sm"
            >
              다음
            </Link>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function pageHref(query: URLSearchParams, page: number) {
  const next = new URLSearchParams(query);
  next.set("page", String(page));
  return `/questions?${next.toString()}`;
}

function QuestionsFallback() {
  return (
    <div className="h-64 rounded-xl border border-slate-200 bg-white" />
  );
}
