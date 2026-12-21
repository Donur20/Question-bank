"use client";

import { useActionState, useEffect, useState } from "react";
import {
  uploadQuestionImage,
  type UploadFormState,
} from "@/app/admin/upload/actions";

const initialState: UploadFormState = {};

export function ImageUploadForm() {
  const [state, formAction, pending] = useActionState(
    uploadQuestionImage,
    initialState,
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  return (
    <form
      action={formAction}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-slate-700">문제 이미지</span>
        <input
          type="file"
          name="image"
          accept="image/jpeg,image/png,image/webp"
          required
          className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-blue-800"
          onChange={(event) => {
            const file = event.target.files?.[0];
            setPreviewUrl((current) => {
              if (current) {
                URL.revokeObjectURL(current);
              }
              return file ? URL.createObjectURL(file) : null;
            });
            setFileName(file?.name ?? "");
          }}
        />
      </label>
      <p className="mt-2 text-xs leading-5 text-slate-500">
        JPG, PNG, WEBP만 올릴 수 있고, 파일은 10MB까지입니다. 이미지는 비공개
        저장소에 보관됩니다.
      </p>
      {previewUrl ? (
        <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
          {/* Local object URL preview before upload. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt={fileName || "선택한 이미지 미리보기"}
            className="max-h-80 w-full object-contain"
          />
        </div>
      ) : null}
      {state.error ? (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-4 inline-flex h-10 items-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white disabled:opacity-60"
      >
        {pending ? "업로드 중..." : "이미지 업로드"}
      </button>
    </form>
  );
}
