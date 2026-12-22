import Link from "next/link";

export function QuestionPager({
  previousHref,
  nextHref,
  position,
  total,
}: {
  previousHref: string | null;
  nextHref: string | null;
  position: number;
  total: number;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      {previousHref ? (
        <Link
          href={previousHref}
          className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700"
        >
          이전 문제
        </Link>
      ) : (
        <span className="inline-flex h-9 items-center rounded-lg border border-slate-100 px-3 text-sm text-slate-400">
          이전 문제
        </span>
      )}
      {position > 0 && total > 0 ? (
        <p className="text-sm text-slate-500">
          {position} / {total}
        </p>
      ) : null}
      {nextHref ? (
        <Link
          href={nextHref}
          className="inline-flex h-9 items-center rounded-lg bg-blue-700 px-3 text-sm font-medium text-white"
        >
          다음 문제
        </Link>
      ) : (
        <span className="inline-flex h-9 items-center rounded-lg bg-slate-100 px-3 text-sm text-slate-400">
          다음 문제
        </span>
      )}
    </div>
  );
}
