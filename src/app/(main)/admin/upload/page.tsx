import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AnalyzeUploadButton } from "@/components/admin/AnalyzeUploadButton";
import { DeleteUploadButton } from "@/components/admin/DeleteUploadButton";
import { ExtractionResultView } from "@/components/admin/ExtractionResultView";
import { ImageUploadForm } from "@/components/admin/ImageUploadForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { isAdminClaim } from "@/lib/auth/roles";
import { getAuthClaims } from "@/lib/supabase/auth";
import {
  EXTRACTION_STATUS_LABELS,
  formatFileSize,
} from "@/lib/storage/images";
import { getUploadBatch, getUploadBatches } from "@/lib/storage/queries";

export const metadata: Metadata = {
  title: "AI 문제 등록",
};

const steps = [
  "이미지 업로드",
  "이미지 미리보기",
  "AI 이미지 분석",
  "문제, 보기, 정답, 해설 추출",
  "추출 결과 검수",
  "문제 수정",
  "정답과 해설 확인",
  "데이터베이스 등록",
];

type UploadSearchParams = {
  batch?: string;
};

export default function UploadPage({
  searchParams,
}: {
  searchParams: Promise<UploadSearchParams>;
}) {
  return (
    <>
      <PageHeader
        title="AI 문제 등록"
        description="JPG, PNG, WEBP 이미지를 비공개 저장소에 올리고 미리 확인합니다. 추출 결과는 검수를 끝내기 전에는 문제은행에 등록되지 않습니다."
      />
      <Suspense fallback={<UploadFallback />}>
        <AdminUploadContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AdminUploadContent({
  searchParams,
}: {
  searchParams: Promise<UploadSearchParams>;
}) {
  const { claims } = await getAuthClaims();

  if (!isAdminClaim(claims)) {
    redirect("/");
  }

  const params = await searchParams;
  const [batches, selected] = await Promise.all([
    getUploadBatches(),
    params.batch ? getUploadBatch(params.batch) : Promise.resolve(null),
  ]);
  const preview = selected ?? batches[0] ?? null;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-4">
        <ImageUploadForm key={preview?.id ?? "empty"} />
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-navy-950">이미지 미리보기</h2>
              <p className="mt-1 text-sm text-slate-500">
                미리보기는 짧은 시간만 유효한 비공개 링크로 표시됩니다.
              </p>
            </div>
            {preview && preview.status !== "registered" ? (
              <DeleteUploadButton batchId={preview.id} />
            ) : null}
          </div>
          {preview ? (
            <div className="mt-4">
              <p className="text-sm font-medium text-navy-950">
                {preview.originalFilename}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {EXTRACTION_STATUS_LABELS[preview.status]} ·{" "}
                {formatFileSize(preview.fileSizeBytes)}
              </p>
              {preview.previewUrl ? (
                <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  {/* Signed URLs are short-lived and host-specific. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preview.previewUrl}
                    alt={preview.originalFilename}
                    className="max-h-[28rem] w-full object-contain"
                  />
                </div>
              ) : (
                <p className="mt-3 text-sm text-red-700">
                  미리보기 링크를 만들지 못했습니다.
                </p>
              )}
              <p className="mt-3 text-xs leading-5 text-slate-500">
                저작권이 있는 자료는 이용 권한이 있을 때만 원문을 저장합니다.
                권한이 없는 자료의 원문은 그대로 등록하지 않습니다.
              </p>
              {preview.status !== "registered" ? (
                <AnalyzeUploadButton batchId={preview.id} />
              ) : null}
              {preview.errorMessage ? (
                <p className="mt-2 text-sm text-red-700">{preview.errorMessage}</p>
              ) : null}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              아직 업로드한 이미지가 없습니다.
            </p>
          )}
        </section>
        {preview?.extraction ? (
          <ExtractionResultView extraction={preview.extraction} />
        ) : null}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-navy-950">최근 업로드</h2>
          {batches.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {batches.map((batch) => (
                <li key={batch.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <Link
                      href={`/admin/upload?batch=${batch.id}`}
                      className="text-sm font-medium text-blue-800"
                    >
                      {batch.originalFilename}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500">
                      {EXTRACTION_STATUS_LABELS[batch.status]} ·{" "}
                      {formatFileSize(batch.fileSizeBytes)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-500">업로드 기록이 없습니다.</p>
          )}
        </section>
      </div>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-navy-950">등록 절차</h2>
        <ol className="mt-4 space-y-3">
          {steps.map((step, index) => (
            <li key={step} className="flex gap-3 text-sm text-slate-700">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-800">
                {index + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function UploadFallback() {
  return (
    <div className="h-64 rounded-xl border border-slate-200 bg-white" />
  );
}
