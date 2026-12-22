import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ExamSession } from "@/components/exam/ExamSession";
import { PageHeader } from "@/components/ui/PageHeader";
import { completeExamIfExpired } from "@/lib/exam/grade";
import { getExamSession, getOwnedExamSession } from "@/lib/exam/queries";

export const metadata: Metadata = {
  title: "시험 진행",
};

export default function ExamSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-96 rounded-xl border border-slate-200 bg-white" />}>
      <ExamSessionContent params={params} />
    </Suspense>
  );
}

async function ExamSessionContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const owned = await getOwnedExamSession(id);

  if (!owned) {
    notFound();
  }

  if (owned.session.status === "completed") {
    redirect(`/exam/${id}/result`);
  }

  const expired = await completeExamIfExpired(id);
  if (expired && "sessionId" in expired) {
    redirect(`/exam/${id}/result`);
  }

  const session = await getExamSession(id);

  if (!session) {
    notFound();
  }

  return (
    <>
      <PageHeader
        title="시험 진행"
        description="답을 고르면 저장됩니다. 제출하기 전에는 정답과 해설이 표시되지 않습니다."
      />
      <ExamSession session={session} />
    </>
  );
}
