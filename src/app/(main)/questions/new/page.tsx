import type { Metadata } from "next";
import { Suspense } from "react";
import { QuestionForm } from "@/components/questions/QuestionForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCatalog } from "@/lib/questions/queries";

export const metadata: Metadata = {
  title: "문제 등록",
};

export default function NewQuestionPage() {
  return (
    <>
      <PageHeader
        title="문제 등록"
        description="과목, 보기, 정답, 해설을 입력해 문제은행에 바로 등록합니다."
      />
      <Suspense fallback={<FormFallback />}>
        <NewQuestionForm />
      </Suspense>
    </>
  );
}

async function NewQuestionForm() {
  const { subjects, chapters } = await getCatalog();
  return <QuestionForm subjects={subjects} chapters={chapters} />;
}

function FormFallback() {
  return (
    <div className="h-96 rounded-xl border border-slate-200 bg-white" />
  );
}
