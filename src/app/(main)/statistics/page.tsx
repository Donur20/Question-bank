import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";

export const metadata: Metadata = {
  title: "학습 통계",
};

const sections = [
  {
    title: "누적 학습량",
    description: "푼 문제 수와 학습 일수가 여기에 모입니다.",
  },
  {
    title: "과목별 정답률",
    description: "과목마다 맞힌 비율을 비교합니다.",
  },
  {
    title: "일별 학습 기록",
    description: "날짜별 풀이 수가 기록됩니다.",
  },
  {
    title: "취약 단원",
    description: "정답률이 낮은 단원을 우선 보여 줍니다.",
  },
  {
    title: "시험 점수 변화",
    description: "완료한 시험의 점수 흐름을 확인합니다.",
  },
];

export default function StatisticsPage() {
  return (
    <>
      <PageHeader
        title="학습 통계"
        description="누적 학습량, 과목별 정답률, 취약 단원, 시험 점수 변화를 확인합니다."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {sections.map((section) => (
          <SectionCard key={section.title} title={section.title}>
            <EmptyState title="기록이 없습니다" description={section.description} />
          </SectionCard>
        ))}
      </div>
    </>
  );
}
