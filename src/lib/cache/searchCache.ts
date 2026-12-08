import type {
  AcademicPaper,
  SearchFacets,
  SearchMode,
  SourceStatusReport,
} from "@/types/academic";

export interface PooledSearchRecord {
  query: string;
  effectiveMode: SearchMode;
  results: AcademicPaper[];
  facets: SearchFacets;
  sourceStatuses: SourceStatusReport[];
  upstreamBatchPage: number;
  hasMoreUpstream: boolean;
}

interface CacheEntry {
  value: PooledSearchRecord;
  expiresAt: number;
}

const DEFAULT_TTL_SECONDS = Number(process.env.SEARCH_CACHE_TTL_SECONDS ?? 900);
const DEFAULT_MAX_ENTRIES = Number(process.env.SEARCH_CACHE_MAX_ENTRIES ?? 250);

class SearchLRUCache {
  private map = new Map<string, CacheEntry>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;

  constructor(ttlSeconds = DEFAULT_TTL_SECONDS, maxEntries = DEFAULT_MAX_ENTRIES) {
    this.ttlMs = Math.max(30, ttlSeconds) * 1000;
    this.maxEntries = Math.max(20, maxEntries);
  }

  get(key: string): PooledSearchRecord | null {
    const entry = this.map.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.map.delete(key);
      return null;
    }

    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }

  set(key: string, value: PooledSearchRecord): void {
    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) {
        this.map.delete(oldestKey);
      }
    }

    this.map.set(key, {
      value,
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  clear(): void {
    this.map.clear();
  }

  size(): number {
    return this.map.size;
  }
}

const globalForCache = globalThis as unknown as {
  __axiomSearchCache?: SearchLRUCache;
};

export const searchCache =
  globalForCache.__axiomSearchCache ?? new SearchLRUCache();

if (process.env.NODE_ENV !== "production") {
  globalForCache.__axiomSearchCache = searchCache;
}
