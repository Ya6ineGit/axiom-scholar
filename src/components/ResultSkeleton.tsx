export function ResultSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6">
      <div className="mb-3 flex gap-2">
        <div className="h-5 w-24 rounded-md bg-slate-200" />
        <div className="h-5 w-32 rounded-md bg-slate-200" />
        <div className="ml-auto h-5 w-16 rounded-md bg-slate-200" />
      </div>
      <div className="h-6 w-4/5 rounded bg-slate-200" />
      <div className="mt-2 h-4 w-2/3 rounded bg-slate-100" />
      <div className="mt-4 space-y-2">
        <div className="h-3.5 w-full rounded bg-slate-100" />
        <div className="h-3.5 w-11/12 rounded bg-slate-100" />
        <div className="h-3.5 w-3/4 rounded bg-slate-100" />
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
        <div className="h-4 w-40 rounded bg-slate-100" />
        <div className="h-8 w-28 rounded-lg bg-slate-200" />
      </div>
    </div>
  );
}
