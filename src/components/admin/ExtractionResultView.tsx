import type { ExtractionResult } from "@/lib/ai/extraction";
import { DIFFICULTY_LABELS } from "@/lib/questions/types";

export function ExtractionResultView({
  extraction,
}: {
  extraction: ExtractionResult;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-navy-950">추출 결과</h2>
      <p className="mt-1 text-sm text-slate-500">
        검수 전 결과입니다. 문제은행에는 아직 등록되지 않습니다.
      </p>
      <p className="mt-3 text-sm text-slate-700">
        과목 {extraction.subject ?? "확인 필요"} · 단원{" "}
        {extraction.chapter ?? "확인 필요"}
      </p>
      {extraction.questions.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          이미지에서 문제를 찾지 못했습니다.
        </p>
      ) : (
        <ol className="mt-4 space-y-4">
          {extraction.questions.map((question, index) => (
            <li
              key={`${question.question_number ?? "q"}-${index}`}
              className="rounded-lg border border-slate-100 p-4"
            >
              <p className="text-xs text-slate-500">
                {question.question_number ?? index + 1}번 ·{" "}
                {DIFFICULTY_LABELS[question.difficulty]}
                {question.confidence !== null
                  ? ` · 신뢰도 ${Math.round(question.confidence * 100)}%`
                  : ""}
              </p>
              <p className="mt-2 text-sm font-medium text-navy-950">
                {question.question_text ?? "문제 지문을 읽지 못했습니다."}
              </p>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {question.options.map((option) => (
                  <li key={option.number}>
                    {option.number}. {option.text}
                    {question.correct_answer === option.number ? " · 정답" : ""}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm text-slate-600">
                해설: {question.explanation ?? "이미지에 해설이 없습니다."}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
