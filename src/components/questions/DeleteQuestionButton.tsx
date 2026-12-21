"use client";

import { deleteQuestion } from "@/app/questions/actions";

export function DeleteQuestionButton({ questionId }: { questionId: string }) {
  return (
    <form
      action={deleteQuestion}
      onSubmit={(event) => {
        if (!window.confirm("이 문제를 삭제할까요?")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="questionId" value={questionId} />
      <button
        type="submit"
        className="h-9 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-700"
      >
        삭제
      </button>
    </form>
  );
}
