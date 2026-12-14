import type {
  AcademicPaper,
  SearchQueryInput,
  SearchResponse,
  SourceId,
  SourceStatusReport,
} from "@/types/academic";
import { searchCache, type PooledSearchRecord } from "@/lib/cache/searchCache";
import { deduplicatePapers } from "@/lib/search/deduplicator";
import {
  applyFilters,
  computeFacets,
  scorePapers,
  sortPapers,
} from "@/lib/search/ranker";
import { searchArxiv } from "@/lib/sources/arxiv";
import { searchCore, SourceNotConfiguredError } from "@/lib/sources/core";
import { searchCrossref } from "@/lib/sources/crossref";
import { searchDoaj } from "@/lib/sources/doaj";
import { searchEuropePmc } from "@/lib/sources/europepmc";
import { searchLaghouat } from "@/lib/sources/laghouat";
import { ACADEMIC_SOURCES, SOURCE_ORDER } from "@/lib/sources/metadata";
import { searchOpenAlex } from "@/lib/sources/openalex";
import { searchPubMed } from "@/lib/sources/pubmed";
import { searchSemanticScholar } from "@/lib/sources/semanticscholar";
import { UpstreamApiError } from "@/lib/utils/fetchWithTimeout";
import { extractDoiFromQuery } from "@/lib/utils/text";

type SourceFetcher = (
  input: SearchQueryInput,
  detectedDoi: string | null
) => Promise<AcademicPaper[]>;

const SOURCE_FETCHERS: Record<SourceId, SourceFetcher> = {
  openalex: searchOpenAlex,
  crossref: searchCrossref,
  europepmc: searchEuropePmc,
  pubmed: searchPubMed,
  arxiv: searchArxiv,
  doaj: searchDoaj,
  semanticscholar: searchSemanticScholar,
  core: searchCore,
  laghouat: searchLaghouat,
};

function buildPoolCacheKey(input: SearchQueryInput): string {
  return JSON.stringify({
    q: input.query.toLowerCase(),
    m: input.mode,
    f: {
      yf: input.filters.yearFrom ?? null,
      yt: input.filters.yearTo ?? null,
      fld: input.filters.field?.toLowerCase() ?? null,
      pt: input.filters.publicationType ?? "all",
      src: input.filters.sources?.slice().sort() ?? null,
      oa: Boolean(input.filters.openAccessOnly),
      pr: Boolean(input.filters.peerReviewedOnly),
      s: input.filters.sort ?? "relevance",
    },
  });
}

async function fetchUpstreamBatch(
  input: SearchQueryInput,
  batchPage: number,
  detectedDoi: string | null
): Promise<{
  papers: AcademicPaper[];
  sourceStatuses: SourceStatusReport[];
}> {
  const effectiveMode = detectedDoi ? "doi" : input.mode;
  const activeSources = input.filters.sources?.length
    ? SOURCE_ORDER.filter((s) => input.filters.sources!.includes(s))
    : SOURCE_ORDER;

  const settled = await Promise.all(
    SOURCE_ORDER.map(async (sourceId): Promise<{
      papers: AcademicPaper[];
      status: SourceStatusReport;
    }> => {
      const meta = ACADEMIC_SOURCES[sourceId];
      if (!activeSources.includes(sourceId)) {
        return {
          papers: [],
          status: {
            source: sourceId,
            name: meta.shortName,
            status: "skipped",
            count: 0,
            latencyMs: 0,
            message: "Filtered out by source selection",
          },
        };
      }

      const t0 = Date.now();
      try {
        const upstreamInput: SearchQueryInput = {
          ...input,
          mode: effectiveMode,
          page: batchPage,
          pageSize: 15,
        };
        const papers = await SOURCE_FETCHERS[sourceId](
          upstreamInput,
          detectedDoi
        );
        return {
          papers,
          status: {
            source: sourceId,
            name: meta.shortName,
            status: "ok",
            count: papers.length,
            latencyMs: Date.now() - t0,
          },
        };
      } catch (err) {
        const latencyMs = Date.now() - t0;
        if (err instanceof SourceNotConfiguredError) {
          return {
            papers: [],
            status: {
              source: sourceId,
              name: meta.shortName,
              status: "not_configured",
              count: 0,
              latencyMs,
              message: err.message,
            },
          };
        }
        if (err instanceof UpstreamApiError) {
          return {
            papers: [],
            status: {
              source: sourceId,
              name: meta.shortName,
              status: err.isTimeout
                ? "timeout"
                : err.isRateLimit
                  ? "rate_limited"
                  : "error",
              count: 0,
              latencyMs,
              message: err.message,
            },
          };
        }
        return {
          papers: [],
          status: {
            source: sourceId,
            name: meta.shortName,
            status: "error",
            count: 0,
            latencyMs,
            message:
              err instanceof Error ? err.message : "Unknown upstream error",
          },
        };
      }
    })
  );

  return {
    papers: settled.flatMap((r) => r.papers),
    sourceStatuses: settled.map((r) => r.status),
  };
}

export async function executeAggregatedSearch(
  input: SearchQueryInput
): Promise<SearchResponse> {
  const startedAt = Date.now();
  const poolKey = buildPoolCacheKey(input);
  const detectedDoi = extractDoiFromQuery(input.query);
  const effectiveMode = detectedDoi ? "doi" : input.mode;

  const startIdx = (input.page - 1) * input.pageSize;
  const endIdx = startIdx + input.pageSize;

  let pool: PooledSearchRecord | null = searchCache.get(poolKey);
  let servedFromCache = false;

  if (pool && (endIdx <= pool.results.length || !pool.hasMoreUpstream)) {
    servedFromCache = true;
  } else {
    const nextBatchPage = pool ? pool.upstreamBatchPage + 1 : 1;
    const batch = await fetchUpstreamBatch(input, nextBatchPage, detectedDoi);

    const combinedRaw = pool
      ? [...pool.results, ...batch.papers]
      : batch.papers;

    const deduplicated = deduplicatePapers(combinedRaw);
    const scored = scorePapers(deduplicated, input.query, effectiveMode);
    const facets = computeFacets(scored);
    const filtered = applyFilters(scored, input.filters);
    const sorted = sortPapers(filtered, input.filters.sort);

    const hasMoreUpstream =
      effectiveMode !== "doi" &&
      nextBatchPage < 5 &&
      batch.sourceStatuses.some((s) => s.status === "ok" && s.count >= 10);

    pool = {
      query: input.query,
      effectiveMode,
      results: sorted,
      facets,
      sourceStatuses: batch.sourceStatuses,
      upstreamBatchPage: nextBatchPage,
      hasMoreUpstream,
    };

    if (batch.sourceStatuses.some((s) => s.status === "ok")) {
      searchCache.set(poolKey, pool);
    }
  }

  const pageResults = pool.results.slice(startIdx, endIdx);
  const hasMore =
    endIdx < pool.results.length ||
    (pool.hasMoreUpstream && input.page < 20);

  return {
    query: pool.query,
    effectiveMode: pool.effectiveMode,
    page: input.page,
    pageSize: input.pageSize,
    totalResults: pool.results.length,
    hasMore,
    cached: servedFromCache,
    tookMs: Math.max(1, Date.now() - startedAt),
    results: pageResults,
    sourceStatuses: pool.sourceStatuses,
    facets: pool.facets,
  };
}
