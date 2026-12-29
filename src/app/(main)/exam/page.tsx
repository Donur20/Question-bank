import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamSetupForm } from "@/components/exam/ExamSetupForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { getExamSetup } from "@/lib/exam/queries";

export const metadata: Metadata = {
  title: "시험 모드",
};

export default function ExamPage() {
  return (
    <>
      <PageHeader
        title="시험 모드"
        description="과목, 단원, 문제 수, 제한 시간을 정하면 문제은행에서 문제가 무작위로 출제됩니다. 시험이 끝나기 전에는 정답과 해설을 보여 주지 않습니다."
      />
      <Suspense fallback={<div className="h-80 max-w-xl rounded-xl border border-slate-200 bg-white" />}>
        <ExamSetupContent />
      </Suspense>
    </>
  );
}

async function ExamSetupContent() {
  const setup = await getExamSetup();

  return (
    <ExamSetupForm
      subjects={setup.subjects}
      chapters={setup.chapters}
      totalQuestions={setup.totalQuestions}
      activeSessionId={setup.activeSessionId}
    />
  );
}
