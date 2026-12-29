import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { getExamResult } from "@/lib/exam/queries";

export const metadata: Metadata = {
  title: "시험 결과",
};

export default function ExamResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-96 rounded-xl border border-slate-200 bg-white" />}>
      <ExamResultContent params={params} />
    </Suspense>
  );
}

async function ExamResultContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getExamResult(id);

  if (!result) {
    notFound();
  }

  return (
    <>
      <PageHeader
        title="시험 결과"
        description={`${result.correctCount}/${result.totalQuestions}문제 정답`}
      />
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">과목</dt>
            <dd className="mt-1 font-medium text-navy-950">{result.subjectName}</dd>
          </div>
          <div>
            <dt className="text-slate-500">단원</dt>
            <dd className="mt-1 font-medium text-navy-950">{result.chapterName}</dd>
          </div>
        </dl>
        <p className="mt-5 text-sm text-slate-500">점수</p>
        <p className="mt-1 text-3xl font-semibold text-navy-950">{result.score}점</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/exam"
            className="inline-flex h-10 items-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
          >
            다시 시험 보기
          </Link>
          <Link
            href="/questions"
            className="inline-flex h-10 items-center rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700"
          >
            문제은행
          </Link>
        </div>
      </div>

      <ol className="space-y-4">
        {result.items.map((item) => (
          <li
            key={item.questionId}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500">
              {item.position}번 · {item.isCorrect ? "정답" : "오답"}
            </p>
            <h2 className="mt-2 text-base font-medium leading-7 text-navy-950">
              {item.questionText}
            </h2>
            <ol className="mt-4 space-y-2">
              {item.options.map((option, optionIndex) => {
                const selected = item.selectedAnswer === option.number;
                const correct = item.correctAnswer === option.number;

                return (
                  <li
                    key={option.number}
                    className={`rounded-lg border px-4 py-3 text-sm ${
                      correct
                        ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                        : selected
                          ? "border-red-200 bg-red-50 text-red-950"
                          : "border-slate-200 text-slate-700"
                    }`}
                  >
                    {optionIndex + 1}. {option.text}
                    {correct ? " · 정답" : null}
                    {selected ? " · 선택" : null}
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              {item.explanation?.trim()
                ? item.explanation
                : "등록된 해설이 없습니다."}
            </p>
          </li>
        ))}
      </ol>
    </>
  );
}
