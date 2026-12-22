"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { saveExamAnswer, submitExam } from "@/app/exam/actions";
import type { ExamSessionView } from "@/lib/exam/types";

function formatRemaining(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function ExamSession({ session }: { session: ExamSessionView }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState(session.answers);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const submittingRef = useRef(false);

  const question = session.questions[index];
  const answeredCount = useMemo(
    () => session.questions.filter((item) => answers[item.id]).length,
    [answers, session.questions],
  );

  useEffect(() => {
    if (!session.endsAt) {
      return;
    }

    const endsAt = session.endsAt;

    function tick() {
      const seconds = Math.max(
        0,
        Math.ceil((new Date(endsAt).getTime() - Date.now()) / 1000),
      );
      setRemaining(seconds);

      if (seconds === 0 && !submittingRef.current) {
        submittingRef.current = true;
        startTransition(async () => {
          const result = await submitExam(session.id);
          if (result?.error) {
            submittingRef.current = false;
            setError(result.error);
          }
        });
      }
    }

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [session.endsAt, session.id]);

  if (!question) {
    return <p className="text-sm text-slate-600">출제된 문제가 없습니다.</p>;
  }

  function choose(answer: number) {
    setAnswers((current) => ({ ...current, [question.id]: answer }));
    setError(null);

    startTransition(async () => {
      const result = await saveExamAnswer(session.id, question.id, answer);
      if (result.error) {
        setError(result.error);
      }
    });
  }

  function submit() {
    const unanswered = session.totalQuestions - answeredCount;
    if (
      unanswered > 0 &&
      !window.confirm(`아직 풀지 않은 문제가 ${unanswered}개 있습니다. 제출할까요?`)
    ) {
      return;
    }

    submittingRef.current = true;
    startTransition(async () => {
      const result = await submitExam(session.id);
      if (result?.error) {
        submittingRef.current = false;
        setError(result.error);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <p className="text-sm text-slate-600">
          {session.subjectName} · {answeredCount}/{session.totalQuestions} 응답
        </p>
        <p className="text-sm font-semibold text-navy-950">
          {session.endsAt
            ? `남은 시간 ${remaining === null ? "--:--" : formatRemaining(remaining)}`
            : "제한 시간 없음"}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {session.questions.map((item, itemIndex) => {
          const answered = Boolean(answers[item.id]);
          const current = itemIndex === index;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setIndex(itemIndex)}
              className={`h-9 min-w-9 rounded-lg border px-2 text-sm ${
                current
                  ? "border-blue-700 bg-blue-700 text-white"
                  : answered
                    ? "border-blue-200 bg-blue-50 text-blue-800"
                    : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              {item.position}
            </button>
          );
        })}
      </div>

      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-medium text-slate-500">
          {question.position} / {session.totalQuestions}
        </p>
        <h2 className="mt-3 text-base font-medium leading-7 text-navy-950">
          {question.questionText}
        </h2>
        <ol className="mt-5 space-y-2">
          {question.options.map((option, optionIndex) => {
            const selected = answers[question.id] === option.number;

            return (
              <li key={option.number}>
                <button
                  type="button"
                  onClick={() => choose(option.number)}
                  className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm ${
                    selected
                      ? "border-blue-700 bg-blue-50 text-navy-950"
                      : "border-slate-200 text-slate-700"
                  }`}
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 text-xs">
                    {optionIndex + 1}
                  </span>
                  {option.text}
                </button>
              </li>
            );
          })}
        </ol>
      </article>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => setIndex((current) => Math.max(0, current - 1))}
          className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          이전 문제
        </button>
        <button
          type="button"
          disabled={index >= session.questions.length - 1}
          onClick={() =>
            setIndex((current) => Math.min(session.questions.length - 1, current + 1))
          }
          className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          다음 문제
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={submit}
          className="h-10 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white disabled:bg-slate-300"
        >
          시험 제출
        </button>
      </div>
    </div>
  );
}
