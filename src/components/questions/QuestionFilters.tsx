"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ChapterOption, SubjectOption } from "@/lib/questions/types";
import { DIFFICULTY_LABELS } from "@/lib/questions/types";

export function QuestionFilters({
  subjects,
  chapters,
  initialQuery,
  initialSubjectId,
  initialChapterId,
  initialDifficulty,
}: {
  subjects: SubjectOption[];
  chapters: ChapterOption[];
  initialQuery: string;
  initialSubjectId: string;
  initialChapterId: string;
  initialDifficulty: string;
}) {
  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const visibleChapters = useMemo(
    () =>
      subjectId
        ? chapters.filter((chapter) => chapter.subject_id === subjectId)
        : chapters,
    [chapters, subjectId],
  );

  return (
    <form className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">검색</span>
          <input
            type="search"
            name="q"
            defaultValue={initialQuery}
            placeholder="문제 내용"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">과목</span>
          <select
            name="subject"
            value={subjectId}
            onChange={(event) => setSubjectId(event.target.value)}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">전체</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">단원</span>
          <select
            name="chapter"
            defaultValue={
              visibleChapters.some((chapter) => chapter.id === initialChapterId)
                ? initialChapterId
                : ""
            }
            key={subjectId}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">전체</option>
            {visibleChapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">난이도</span>
          <select
            name="difficulty"
            defaultValue={initialDifficulty}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">전체</option>
            {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          className="h-10 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
        >
          조회
        </button>
        <Link
          href="/questions"
          className="inline-flex h-10 items-center rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700"
        >
          초기화
        </Link>
      </div>
    </form>
  );
}
