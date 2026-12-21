export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-medium text-slate-500">{label}</h2>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-navy-950">
        {value}
      </p>
      <p className="mt-2 text-xs leading-5 text-slate-400">{hint}</p>
    </section>
  );
}
