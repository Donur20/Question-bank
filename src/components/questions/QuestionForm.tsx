"use client";

import { useActionState, useMemo, useState } from "react";
import { createQuestion, updateQuestion } from "@/app/questions/actions";
import type {
  ChapterOption,
  QuestionDetail,
  QuestionFormState,
  SubjectOption,
} from "@/lib/questions/types";
import { DIFFICULTY_LABELS } from "@/lib/questions/types";

const initialState: QuestionFormState = {};

export function QuestionForm({
  subjects,
  chapters,
  question,
}: {
  subjects: SubjectOption[];
  chapters: ChapterOption[];
  question?: QuestionDetail;
}) {
  const action = question ? updateQuestion : createQuestion;
  const [state, formAction, pending] = useActionState(action, initialState);
  const [subjectId, setSubjectId] = useState(
    question?.subject_id ?? subjects[0]?.id ?? "",
  );
  const visibleChapters = useMemo(
    () => chapters.filter((chapter) => chapter.subject_id === subjectId),
    [chapters, subjectId],
  );

  return (
    <form action={formAction} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      {question ? <input type="hidden" name="questionId" value={question.id} /> : null}
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">과목</span>
          <select
            name="subjectId"
            required
            value={subjectId}
            onChange={(event) => setSubjectId(event.target.value)}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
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
            name="chapterId"
            defaultValue={question?.chapter_id ?? ""}
            key={subjectId}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">선택 안 함</option>
            {visibleChapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">문제 번호</span>
          <input
            name="questionNumber"
            type="number"
            min={1}
            defaultValue={question?.question_number ?? ""}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">난이도</span>
          <select
            name="difficulty"
            defaultValue={question?.difficulty ?? "medium"}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">정답</span>
          <select
            name="correctAnswer"
            required
            defaultValue={question?.correct_answer ?? ""}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">선택</option>
            {[1, 2, 3, 4, 5].map((number) => (
              <option key={number} value={number}>
                {number}번
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-slate-700">문제 내용</span>
        <textarea
          name="questionText"
          required
          rows={5}
          defaultValue={question?.question_text ?? ""}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
        />
      </label>
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((number) => (
          <label key={number} className="block text-sm">
            <span className="mb-1.5 block font-medium text-slate-700">
              보기 {number}
              {number === 5 ? " (선택)" : ""}
            </span>
            <input
              name={`option${number}`}
              defaultValue={
                question?.options.find((option) => option.number === number)
                  ?.text ?? ""
              }
              required={number <= 4}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            />
          </label>
        ))}
      </div>
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-slate-700">해설</span>
        <textarea
          name="explanation"
          rows={4}
          defaultValue={question?.explanation ?? ""}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
        />
      </label>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">출처</span>
          <input
            name="sourceName"
            defaultValue={question?.source_name ?? ""}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">출처 페이지</span>
          <input
            name="sourcePage"
            type="number"
            min={1}
            defaultValue={question?.source_page ?? ""}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
          />
        </label>
      </div>
      {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="h-10 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white disabled:bg-slate-300"
      >
        {pending ? "저장 중..." : question ? "수정 저장" : "문제 등록"}
      </button>
    </form>
  );
}
