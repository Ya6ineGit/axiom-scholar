"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowUpDown,
  FileSearch,
  Loader2,
  SlidersHorizontal,
} from "lucide-react";
import { FilterSidebar } from "@/components/FilterSidebar";
import { PaperCard } from "@/components/PaperCard";
import { ResultSkeleton } from "@/components/ResultSkeleton";
import { SearchBar } from "@/components/SearchBar";
import { SourceStatusBar } from "@/components/SourceStatusBar";
import type {
  AcademicPaper,
  PublicationType,
  SearchFilters,
  SearchMode,
  SearchResponse,
  SortOption,
  SourceId,
} from "@/types/academic";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "relevance", label: "Sort: Relevance" },
  { value: "date_desc", label: "Sort: Newest First" },
  { value: "date_asc", label: "Sort: Oldest First" },
  { value: "citations_desc", label: "Sort: Most Cited" },
];

function parseFiltersFromParams(sp: URLSearchParams): SearchFilters {
  const yearFrom = sp.get("yearFrom") ? Number(sp.get("yearFrom")) : undefined;
  const yearTo = sp.get("yearTo") ? Number(sp.get("yearTo")) : undefined;
  const field = sp.get("field") || undefined;
  const publicationType = (sp.get("type") as PublicationType | "all") || "all";
  const sourcesRaw = sp.get("sources");
  const sources = sourcesRaw
    ? (sourcesRaw.split(",").filter(Boolean) as SourceId[])
    : undefined;
  const openAccessOnly = sp.get("oa") === "true";
  const peerReviewedOnly = sp.get("peerReviewed") === "true";
  const sort = (sp.get("sort") as SortOption) || "relevance";

  return {
    yearFrom: yearFrom && !Number.isNaN(yearFrom) ? yearFrom : undefined,
    yearTo: yearTo && !Number.isNaN(yearTo) ? yearTo : undefined,
    field,
    publicationType,
    sources: sources && sources.length > 0 ? sources : undefined,
    openAccessOnly,
    peerReviewedOnly,
    sort,
  };
}

function buildUrlQuery(
  query: string,
  mode: SearchMode,
  filters: SearchFilters
): string {
  const params = new URLSearchParams();
  params.set("q", query);
  params.set("mode", mode);
  if (filters.yearFrom) params.set("yearFrom", String(filters.yearFrom));
  if (filters.yearTo) params.set("yearTo", String(filters.yearTo));
  if (filters.field) params.set("field", filters.field);
  if (filters.publicationType && filters.publicationType !== "all") {
    params.set("type", filters.publicationType);
  }
  if (filters.sources && filters.sources.length > 0) {
    params.set("sources", filters.sources.join(","));
  }
  if (filters.openAccessOnly) params.set("oa", "true");
  if (filters.peerReviewedOnly) params.set("peerReviewed", "true");
  if (filters.sort && filters.sort !== "relevance") {
    params.set("sort", filters.sort);
  }
  return params.toString();
}

export function SearchResultsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const query = searchParams.get("q") || "";
  const mode = (searchParams.get("mode") as SearchMode) || "all";
  const filters = parseFiltersFromParams(searchParams);

  const [results, setResults] = useState<AcademicPaper[]>([]);
  const [meta, setMeta] = useState<Omit<SearchResponse, "results"> | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const querySignature = buildUrlQuery(query, mode, filters);

  const fetchPage = useCallback(
    async (targetPage: number, append: boolean) => {
      if (!query.trim()) {
        setResults([]);
        setMeta(null);
        setError(null);
        return;
      }

      if (!append) {
        abortRef.current?.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
      }

      try {
        const apiQuery = `${querySignature}&page=${targetPage}&pageSize=15`;
        const res = await fetch(`/api/search?${apiQuery}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as SearchResponse & { error?: string };

        if (!res.ok) {
          throw new Error(data.error || "Failed to retrieve search results.");
        }

        setMeta({
          query: data.query,
          effectiveMode: data.effectiveMode,
          page: data.page,
          pageSize: data.pageSize,
          totalResults: data.totalResults,
          hasMore: data.hasMore,
          cached: data.cached,
          tookMs: data.tookMs,
          sourceStatuses: data.sourceStatuses,
          facets: data.facets,
        });

        if (append) {
          setResults((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            const uniqueNew = data.results.filter((p) => !seen.has(p.id));
            return [...prev, ...uniqueNew];
          });
        } else {
          setResults(data.results);
        }
        setPage(targetPage);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while searching."
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [query, querySignature]
  );

  useEffect(() => {
    setPage(1);
    fetchPage(1, false);
    return () => abortRef.current?.abort();
  }, [fetchPage]);

  const navigateWithFilters = (
    nextQuery: string,
    nextMode: SearchMode,
    nextFilters: SearchFilters
  ) => {
    const qs = buildUrlQuery(nextQuery, nextMode, nextFilters);
    router.push(`/search?${qs}`);
  };

  const handleFiltersChange = (nextFilters: SearchFilters) => {
    navigateWithFilters(query, mode, nextFilters);
  };

  const handleResetFilters = () => {
    navigateWithFilters(query, mode, { sort: filters.sort });
  };

  return (
    <div className="min-h-[80vh] bg-ivory-50">
      {/* Top Compact Search Header */}
      <div className="border-b border-slate-200 bg-white px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SearchBar
            initialQuery={query}
            initialMode={mode}
            variant="compact"
            onSearchSubmit={(nextQ, nextMode) =>
              navigateWithFilters(nextQ, nextMode, filters)
            }
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {!query.trim() ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <FileSearch className="mx-auto h-10 w-10 text-accent-500" />
            <h1 className="mt-4 font-serif text-2xl font-bold text-navy-900">
              Start an Academic Search
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Enter a scientific question, keyword, article title, author name,
              institution, or DOI above to query verified scholarly databases.
            </p>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Sidebar Filters */}
            <div className="lg:col-span-3">
              <FilterSidebar
                filters={filters}
                facets={meta?.facets}
                onChange={handleFiltersChange}
                onReset={handleResetFilters}
                mobileOpen={mobileFiltersOpen}
                onCloseMobile={() => setMobileFiltersOpen(false)}
              />
            </div>

            {/* Results Column */}
            <div className="space-y-5 lg:col-span-9">
              {/* Query Heading & Sort Controls */}
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="font-serif text-xl font-bold text-navy-900 sm:text-2xl">
                    Results for &ldquo;{query}&rdquo;
                  </h1>
                  {meta && !loading && (
                    <p className="mt-1 text-sm text-slate-600">
                      Showing{" "}
                      <span className="font-semibold text-navy-900">
                        {results.length}
                      </span>{" "}
                      of{" "}
                      <span className="font-semibold text-navy-900">
                        {meta.totalResults}
                      </span>{" "}
                      deduplicated publications
                      {meta.effectiveMode !== "all" && (
                        <span className="ml-1.5 rounded bg-slate-200/70 px-1.5 py-0.5 text-xs font-medium uppercase text-navy-800">
                          {meta.effectiveMode} mode
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-navy-900 shadow-sm lg:hidden"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-accent-600" />
                    Filters
                  </button>

                  <div className="relative flex items-center">
                    <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
                    <select
                      aria-label="Sort results"
                      value={filters.sort ?? "relevance"}
                      onChange={(e) =>
                        handleFiltersChange({
                          ...filters,
                          sort: e.target.value as SortOption,
                        })
                      }
                      className="rounded-xl border border-slate-300 bg-white py-2 pl-8 pr-4 text-sm font-medium text-navy-900 shadow-sm focus:border-accent-500 focus:outline-none"
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Live Upstream API Attribution Bar */}
              {meta && !loading && (
                <SourceStatusBar
                  statuses={meta.sourceStatuses}
                  cached={meta.cached}
                  tookMs={meta.tookMs}
                />
              )}

              {/* Loading Skeletons */}
              {loading && (
                <div className="space-y-4" aria-busy="true" aria-label="Loading search results">
                  <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-medium text-sky-900">
                    <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
                    <span>
                      Querying OpenAlex, Crossref, Europe PMC, PubMed, arXiv,
                      DOAJ, and Semantic Scholar in parallel...
                    </span>
                  </div>
                  <ResultSkeleton />
                  <ResultSkeleton />
                  <ResultSkeleton />
                </div>
              )}

              {/* Error State */}
              {!loading && error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                    <div>
                      <h2 className="text-base font-semibold">
                        Search Request Could Not Complete
                      </h2>
                      <p className="mt-1 text-sm text-rose-800">{error}</p>
                      <button
                        type="button"
                        onClick={() => fetchPage(1, false)}
                        className="mt-3 rounded-lg bg-rose-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                      >
                        Retry Search
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Empty Results State */}
              {!loading && !error && meta && results.length === 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
                  <FileSearch className="mx-auto h-10 w-10 text-slate-400" />
                  <h2 className="mt-4 font-serif text-xl font-bold text-navy-900">
                    No Matching Academic Publications Found
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                    None of the queried scholarly APIs returned publications
                    matching your query and active filters. Try broadening your
                    keywords, clearing year or peer-review filters, or switching
                    to All Fields mode.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-5 rounded-xl bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-accent-600"
                  >
                    Clear Active Filters
                  </button>
                </div>
              )}

              {/* Academic Publication Cards */}
              {!loading && !error && results.length > 0 && (
                <div className="space-y-4">
                  {results.map((paper, idx) => (
                    <PaperCard key={paper.id} paper={paper} index={idx} />
                  ))}
                </div>
              )}

              {/* Load More / Pagination */}
              {!loading && !error && meta?.hasMore && (
                <div className="flex flex-col items-center gap-2 pt-4">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => fetchPage(page + 1, true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-navy-900 shadow-sm transition-all hover:border-accent-500 hover:text-accent-600 disabled:opacity-60"
                  >
                    {loadingMore ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Loading Additional Papers...</span>
                      </>
                    ) : (
                      <span>Load More Academic Results</span>
                    )}
                  </button>
                  <span className="text-xs text-slate-500">
                    Page {page} · Showing {results.length} unique papers
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
