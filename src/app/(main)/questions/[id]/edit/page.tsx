import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { QuestionForm } from "@/components/questions/QuestionForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCatalog, getQuestionDetail } from "@/lib/questions/queries";

export const metadata: Metadata = {
  title: "문제 수정",
};

export default function EditQuestionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <>
      <PageHeader
        title="문제 수정"
        description="문제 내용, 보기, 정답, 해설을 수정합니다."
      />
      <Suspense fallback={<FormFallback />}>
        <EditQuestionForm params={params} />
      </Suspense>
    </>
  );
}

async function EditQuestionForm({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [question, catalog] = await Promise.all([
    getQuestionDetail(id),
    getCatalog(),
  ]);

  if (!question) {
    notFound();
  }

  return (
    <QuestionForm
      subjects={catalog.subjects}
      chapters={catalog.chapters}
      question={question}
    />
  );
}

function FormFallback() {
  return (
    <div className="h-96 rounded-xl border border-slate-200 bg-white" />
  );
}
