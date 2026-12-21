"use client";

import { deleteQuestionImage } from "@/app/admin/upload/actions";

export function DeleteUploadButton({ batchId }: { batchId: string }) {
  return (
    <form
      action={deleteQuestionImage}
      onSubmit={(event) => {
        if (!window.confirm("이 업로드 이미지를 삭제할까요?")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="batchId" value={batchId} />
      <button
        type="submit"
        className="h-9 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-700"
      >
        삭제
      </button>
    </form>
  );
}
