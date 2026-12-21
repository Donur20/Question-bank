"use client";

import { useActionState } from "react";
import {
  analyzeQuestionImage,
  type AnalyzeFormState,
} from "@/app/admin/upload/actions";

const initialState: AnalyzeFormState = {};

export function AnalyzeUploadButton({ batchId }: { batchId: string }) {
  const [state, formAction, pending] = useActionState(
    analyzeQuestionImage,
    initialState,
  );

  return (
    <form action={formAction} className="mt-4">
      <input type="hidden" name="batchId" value={batchId} />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 items-center rounded-lg bg-navy-950 px-4 text-sm font-semibold text-white disabled:opacity-60"
      >
        {pending ? "분석 중..." : "이미지 분석"}
      </button>
      {state.error ? (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
