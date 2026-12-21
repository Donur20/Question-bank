import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "시험 모드",
};

export default function ExamPage() {
  return (
    <>
      <PageHeader
        title="시험 모드"
        description="과목과 문제 수, 제한 시간을 정하면 문제가 무작위로 출제됩니다. 시험이 끝나기 전에는 정답과 해설을 보여 주지 않습니다."
      />
      <form className="max-w-xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="space-y-4">
          <SelectField label="과목" options={["과목을 선택하세요"]} />
          <SelectField label="문제 수" options={["10문제", "20문제", "30문제"]} />
          <SelectField label="제한 시간" options={["20분", "40분", "60분"]} />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" disabled className="h-4 w-4" />
            보기 순서 섞기
          </label>
        </div>
        <button
          type="button"
          disabled
          className="mt-6 h-11 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          시험 시작
        </button>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          출제, 답안 이동, 자동 채점은 시험 모드 단계에서 서버에서 처리됩니다.
        </p>
      </form>
    </>
  );
}

function SelectField({ label, options }: { label: string; options: string[] }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-slate-700">{label}</span>
      <select
        disabled
        className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500"
        defaultValue={options[0]}
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
