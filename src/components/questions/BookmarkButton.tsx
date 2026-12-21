import { toggleBookmark } from "@/app/questions/actions";

export function BookmarkButton({
  questionId,
  bookmarked,
  nextPath,
}: {
  questionId: string;
  bookmarked: boolean;
  nextPath: string;
}) {
  return (
    <form action={toggleBookmark}>
      <input type="hidden" name="questionId" value={questionId} />
      <input type="hidden" name="next" value={nextPath} />
      <button
        type="submit"
        className={`h-9 rounded-lg border px-3 text-sm font-medium ${
          bookmarked
            ? "border-blue-200 bg-blue-50 text-blue-800"
            : "border-slate-200 text-slate-700"
        }`}
      >
        {bookmarked ? "즐겨찾기 해제" : "즐겨찾기"}
      </button>
    </form>
  );
}
