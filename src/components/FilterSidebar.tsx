"use client";

import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { ACADEMIC_SOURCES, SOURCE_ORDER } from "@/lib/sources/metadata";
import type {
  PublicationType,
  SearchFacets,
  SearchFilters,
  SourceId,
} from "@/types/academic";

const PUBLICATION_TYPES: { value: PublicationType | "all"; label: string }[] = [
  { value: "all", label: "All Publication Types" },
  { value: "journal-article", label: "Journal Articles" },
  { value: "review", label: "Review Articles" },
  { value: "preprint", label: "Preprints" },
  { value: "conference-paper", label: "Conference Papers" },
  { value: "thesis", label: "Theses & Dissertations" },
  { value: "report", label: "Official Reports" },
  { value: "book-chapter", label: "Books & Chapters" },
];

interface FilterSidebarProps {
  filters: SearchFilters;
  facets?: SearchFacets;
  onChange: (next: SearchFilters) => void;
  onReset: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function FilterSidebar({
  filters,
  facets,
  onChange,
  onReset,
  mobileOpen = false,
  onCloseMobile,
}: FilterSidebarProps) {
  const toggleSource = (sourceId: SourceId) => {
    const current = filters.sources ?? [];
    const exists = current.includes(sourceId);
    const nextSources = exists
      ? current.filter((s) => s !== sourceId)
      : [...current, sourceId];
    onChange({
      ...filters,
      sources: nextSources.length > 0 ? nextSources : undefined,
    });
  };

  const hasActiveFilters = Boolean(
    filters.yearFrom ||
      filters.yearTo ||
      filters.field ||
      (filters.publicationType && filters.publicationType !== "all") ||
      (filters.sources && filters.sources.length > 0) ||
      filters.openAccessOnly ||
      filters.peerReviewedOnly
  );

  const content = (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-accent-600" />
          <h2 className="text-sm font-semibold text-navy-900">
            Refine Results
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent-600 hover:text-accent-500"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
              aria-label="Close filters"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Credibility & Access Toggles */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Verification &amp; Access
        </h3>
        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(filters.peerReviewedOnly)}
            onChange={(e) =>
              onChange({ ...filters, peerReviewedOnly: e.target.checked })
            }
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-accent-600 focus:ring-accent-500"
          />
          <span>
            <span className="block font-medium text-navy-900">
              Verified Peer-Reviewed Only
            </span>
            <span className="block text-xs text-slate-500">
              Excludes preprints &amp; unverified metadata
            </span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(filters.openAccessOnly)}
            onChange={(e) =>
              onChange({ ...filters, openAccessOnly: e.target.checked })
            }
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-accent-600 focus:ring-accent-500"
          />
          <span>
            <span className="block font-medium text-navy-900">
              Open Access Only
            </span>
            <span className="block text-xs text-slate-500">
              Verified free full-text availability
            </span>
          </span>
        </label>
      </div>

      {/* Publication Year */}
      <div className="space-y-2.5 border-t border-slate-100 pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Publication Year
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="year-from"
              className="mb-1 block text-[11px] font-medium text-slate-500"
            >
              From
            </label>
            <input
              id="year-from"
              type="number"
              min={1800}
              max={new Date().getFullYear() + 1}
              placeholder="e.g. 2018"
              value={filters.yearFrom ?? ""}
              onChange={(e) =>
                onChange({
                  ...filters,
                  yearFrom: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-navy-900 focus:border-accent-500 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="year-to"
              className="mb-1 block text-[11px] font-medium text-slate-500"
            >
              To
            </label>
            <input
              id="year-to"
              type="number"
              min={1800}
              max={new Date().getFullYear() + 1}
              placeholder="e.g. 2026"
              value={filters.yearTo ?? ""}
              onChange={(e) =>
                onChange({
                  ...filters,
                  yearTo: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-navy-900 focus:border-accent-500 focus:outline-none"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {[2024, 2022, 2020].map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() =>
                onChange({
                  ...filters,
                  yearFrom: yr,
                  yearTo: undefined,
                })
              }
              className={`rounded-md px-2 py-0.5 text-xs font-medium transition-colors ${
                filters.yearFrom === yr && !filters.yearTo
                  ? "bg-navy-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Since {yr}
            </button>
          ))}
        </div>
      </div>

      {/* Publication Type */}
      <div className="space-y-2 border-t border-slate-100 pt-4">
        <label
          htmlFor="pub-type-select"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
        >
          Publication Type
        </label>
        <select
          id="pub-type-select"
          value={filters.publicationType ?? "all"}
          onChange={(e) =>
            onChange({
              ...filters,
              publicationType: e.target.value as PublicationType | "all",
            })
          }
          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-navy-900 focus:border-accent-500 focus:outline-none"
        >
          {PUBLICATION_TYPES.map((pt) => (
            <option key={pt.value} value={pt.value}>
              {pt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Research Field Filter */}
      <div className="space-y-2 border-t border-slate-100 pt-4">
        <label
          htmlFor="field-filter"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
        >
          Research Field
        </label>
        <input
          id="field-filter"
          type="text"
          placeholder="e.g. Genetics, Physics, AI..."
          value={filters.field ?? ""}
          onChange={(e) =>
            onChange({
              ...filters,
              field: e.target.value || undefined,
            })
          }
          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-navy-900 focus:border-accent-500 focus:outline-none"
        />
        {facets && facets.fields.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {facets.fields.slice(0, 6).map((f) => (
              <button
                key={f.field}
                type="button"
                onClick={() =>
                  onChange({
                    ...filters,
                    field: filters.field === f.field ? undefined : f.field,
                  })
                }
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  filters.field?.toLowerCase() === f.field.toLowerCase()
                    ? "bg-accent-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {f.field} ({f.count})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Source Databases */}
      <div className="space-y-2.5 border-t border-slate-100 pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Source Databases
        </h3>
        <div className="space-y-2">
          {SOURCE_ORDER.map((sourceId) => {
            const meta = ACADEMIC_SOURCES[sourceId];
            const checked = Boolean(filters.sources?.includes(sourceId));
            const facetCount = facets?.sources.find(
              (s) => s.source === sourceId
            )?.count;

            return (
              <label
                key={sourceId}
                className="flex cursor-pointer items-center justify-between text-sm text-slate-700"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSource(sourceId)}
                    className="h-4 w-4 rounded border-slate-300 text-accent-600 focus:ring-accent-500"
                  />
                  <span>{meta.shortName}</span>
                </span>
                {facetCount !== undefined && (
                  <span className="font-mono text-xs text-slate-400">
                    {facetCount}
                  </span>
                )}
              </label>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-400">
          Leave all unchecked to search across all available academic sources.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block">{content}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full w-80 max-w-full overflow-y-auto bg-ivory-50 p-4 shadow-2xl">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
