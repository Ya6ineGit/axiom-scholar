import { AlertTriangle, CheckCircle2, Clock, KeyRound, MinusCircle } from "lucide-react";
import type { SourceStatusReport } from "@/types/academic";

interface SourceStatusBarProps {
  statuses: SourceStatusReport[];
  cached: boolean;
  tookMs: number;
}

export function SourceStatusBar({
  statuses,
  cached,
  tookMs,
}: SourceStatusBarProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Academic API Attribution &amp; Live Status
        </span>
        <span className="font-mono text-xs text-slate-500">
          {tookMs} ms {cached ? "· cached" : "· live query"}
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2">
        {statuses.map((s) => {
          if (s.status === "skipped") return null;

          if (s.status === "ok") {
            return (
              <span
                key={s.source}
                title={`${s.name}: ${s.count} records in ${s.latencyMs}ms`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-xs font-medium text-emerald-900"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>{s.name}</span>
                <span className="font-mono text-[11px] text-emerald-700">
                  ({s.count})
                </span>
              </span>
            );
          }

          if (s.status === "not_configured") {
            return (
              <span
                key={s.source}
                title={s.message || `${s.name} requires an optional API key`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-500"
              >
                <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                <span>{s.name} (API Key Needed)</span>
              </span>
            );
          }

          if (s.status === "timeout" || s.status === "rate_limited") {
            return (
              <span
                key={s.source}
                title={s.message || `${s.name} temporarily unavailable`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs text-amber-800"
              >
                <Clock className="h-3.5 w-3.5 text-amber-600" />
                <span>
                  {s.name} ({s.status === "timeout" ? "Timeout" : "Rate Limited"})
                </span>
              </span>
            );
          }

          return (
            <span
              key={s.source}
              title={s.message || `${s.name} returned an error`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs text-rose-800"
            >
              {s.status === "error" ? (
                <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
              ) : (
                <MinusCircle className="h-3.5 w-3.5 text-rose-500" />
              )}
              <span>{s.name} (Unavailable)</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
