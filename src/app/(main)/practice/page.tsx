import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "연습 모드",
};

const optionSlots = ["보기 1", "보기 2", "보기 3", "보기 4", "보기 5"];

export default function PracticePage() {
  return (
    <>
      <PageHeader
        title="연습 모드"
        description="문제를 한 개씩 풀고, 답을 고르면 정답과 해설을 바로 확인합니다."
      />
      <article className="max-w-3xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-medium text-blue-700">화면 예시</p>
        <h2 className="mt-3 text-base font-medium leading-7 text-slate-400">
          문제 지문이 이 영역에 표시됩니다.
        </h2>
        <ol className="mt-5 space-y-2">
          {optionSlots.map((option, index) => (
            <li key={option}>
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 text-sm text-slate-400">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 text-xs">
                  {index + 1}
                </span>
                {option}
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            disabled
            className="h-10 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            정답 확인
          </button>
          <button
            type="button"
            disabled
            className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-400"
          >
            다음 문제
          </button>
        </div>
      </article>
    </>
  );
}
