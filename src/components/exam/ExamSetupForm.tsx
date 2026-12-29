"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { startExam } from "@/app/exam/actions";
import {
  EXAM_QUESTION_COUNTS,
  EXAM_TIME_LIMITS,
  type ExamChapterChoice,
  type ExamSetupState,
  type ExamSubjectChoice,
} from "@/lib/exam/types";

const initialState: ExamSetupState = {};

export function ExamSetupForm({
  subjects,
  chapters,
  totalQuestions,
  activeSessionId,
}: {
  subjects: ExamSubjectChoice[];
  chapters: ExamChapterChoice[];
  totalQuestions: number;
  activeSessionId: string | null;
}) {
  const [state, formAction, pending] = useActionState(startExam, initialState);
  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const visibleChapters = useMemo(
    () => chapters.filter((chapter) => chapter.subjectId === subjectId),
    [chapters, subjectId],
  );
  const selectedChapter = visibleChapters.find((chapter) => chapter.id === chapterId);

  return (
    <div className="max-w-xl space-y-4">
      {activeSessionId ? (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          <p>진행 중인 시험이 있습니다.</p>
          <Link
            href={`/exam/${activeSessionId}`}
            className="mt-3 inline-flex h-9 items-center rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white"
          >
            이어서 풀기
          </Link>
        </div>
      ) : null}

      <form action={formAction} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="space-y-4">
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-slate-700">과목</span>
            <select
              name="subjectId"
              value={subjectId}
              onChange={(event) => {
                setSubjectId(event.target.value);
                setChapterId("");
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="">전체 과목 ({totalQuestions}문제)</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name} ({subject.questionCount}문제)
                </option>
              ))}
            </select>
          </label>

          {subjectId ? (
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-slate-700">단원</span>
              <select
                name="chapterId"
                value={selectedChapter ? chapterId : ""}
                onChange={(event) => setChapterId(event.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="">
                  전체 단원 (
                  {visibleChapters.reduce(
                    (sum, chapter) => sum + chapter.questionCount,
                    0,
                  )}
                  문제)
                </option>
                {visibleChapters.map((chapter) => (
                  <option key={chapter.id} value={chapter.id}>
                    {chapter.name} ({chapter.questionCount}문제)
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-slate-700">문제 수</span>
            <select
              name="questionCount"
              defaultValue="10"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              {EXAM_QUESTION_COUNTS.map((count) => (
                <option key={count} value={count}>
                  {count}문제
                </option>
              ))}
              <option value="all">등록된 문제 전부</option>
            </select>
          </label>

          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-slate-700">제한 시간</span>
            <select
              name="timeLimit"
              defaultValue="20"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              {EXAM_TIME_LIMITS.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes}분
                </option>
              ))}
              <option value="none">제한 없음</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name="shuffleOptions" className="h-4 w-4" />
            보기 순서 섞기
          </label>
        </div>

        {state.error ? (
          <p className="mt-4 text-sm text-red-700">{state.error}</p>
        ) : null}

        <button
          type="submit"
          disabled={pending || totalQuestions === 0}
          className="mt-6 h-11 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {pending ? "시험 준비 중" : "시험 시작"}
        </button>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          선택한 과목과 단원의 등록 문제에서 무작위로 출제하고, 제출하면 서버에서 채점합니다.
          시험이 끝나기 전에는 정답과 해설을 보여 주지 않습니다.
        </p>
      </form>
    </div>
  );
}
