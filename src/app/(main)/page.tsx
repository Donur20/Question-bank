import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatCard } from "@/components/ui/StatCard";
import { getLatestExamScore } from "@/lib/exam/queries";
import {
  getApprovedQuestionCount,
  getRecentQuestions,
} from "@/lib/questions/queries";

export const metadata: Metadata = {
  title: "대시보드",
};

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="대시보드"
        description="등록한 문제와 학습 기록을 한 화면에서 확인합니다."
      />
      <Suspense fallback={<DashboardFallback />}>
        <DashboardContent />
      </Suspense>
    </>
  );
}

async function DashboardContent() {
  const [questionCount, recentQuestions, latestExam] = await Promise.all([
    getApprovedQuestionCount(),
    getRecentQuestions(),
    getLatestExamScore(),
  ]);

  const stats = [
    {
      label: "전체 등록 문제",
      value: String(questionCount),
      hint: "검수 후 등록된 문제",
    },
    { label: "오늘 푼 문제", value: "0", hint: "오늘 제출한 답안" },
    { label: "누적 정답률", value: "—", hint: "채점된 답안이 없습니다" },
    {
      label: "최근 시험 점수",
      value: latestExam ? `${latestExam.score}점` : "—",
      hint: latestExam
        ? `${latestExam.correctCount}/${latestExam.totalQuestions}문제 정답`
        : "완료한 시험이 없습니다",
    },
  ];

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <SectionCard title="과목별 학습 현황">
          <EmptyState
            title="표시할 과목이 없습니다"
            description="과목과 단원을 데이터베이스에 만든 뒤 과목별 풀이 수가 여기에 표시됩니다."
          />
        </SectionCard>
        <SectionCard title="최근 틀린 문제">
          <EmptyState
            title="틀린 문제가 없습니다"
            description="시험과 연습에서 틀린 문제가 자동으로 모입니다."
          />
        </SectionCard>
        <SectionCard title="최근 등록한 문제">
          {recentQuestions.length === 0 ? (
            <EmptyState
              title="등록한 문제가 없습니다"
              description="문제은행에서 직접 등록하거나, AI 검수를 마친 문제가 여기에 나타납니다."
            />
          ) : (
            <ul className="space-y-3">
              {recentQuestions.map((question) => (
                <li key={question.id}>
                  <Link
                    href={`/questions/${question.id}`}
                    className="block text-sm leading-6 text-navy-950"
                  >
                    <span className="text-xs text-slate-500">
                      {question.subject_name}
                    </span>
                    <span className="mt-1 block">{question.question_text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </>
  );
}

function DashboardFallback() {
  return (
    <div className="h-80 rounded-xl border border-slate-200 bg-white" />
  );
}
