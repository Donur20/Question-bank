import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";

export const metadata: Metadata = {
  title: "오답노트",
};

export default function WrongAnswersPage() {
  return (
    <>
      <PageHeader
        title="오답노트"
        description="틀린 문제만 모아서 다시 풀고, 같은 문제를 몇 번 틀렸는지 확인합니다."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="오답 정답률" value="—" hint="다시 푼 기록이 없습니다" />
        <StatCard label="저장된 오답" value="0" hint="틀린 문제가 자동으로 저장됩니다" />
      </div>
      <div className="mt-4">
        <EmptyState
          title="오답 문제가 없습니다"
          description="시험과 연습에서 틀린 문제만 다시 푸는 목록이 여기에 표시됩니다."
        />
      </div>
      <button
        type="button"
        disabled
        className="mt-4 h-10 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        오답만 다시 풀기
      </button>
    </>
  );
}
