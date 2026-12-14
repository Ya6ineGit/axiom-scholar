export type SourceId =
  | "openalex"
  | "crossref"
  | "europepmc"
  | "pubmed"
  | "arxiv"
  | "core"
  | "doaj"
  | "semanticscholar"
  | "laghouat";

export type SearchMode = "all" | "title" | "author" | "doi" | "institution";

export type PublicationType =
  | "journal-article"
  | "preprint"
  | "conference-paper"
  | "review"
  | "book-chapter"
  | "thesis"
  | "report"
  | "other";

export type PeerReviewStatus =
  | "verified_peer_reviewed"
  | "preprint"
  | "unverified";

export type OpenAccessStatus = "open_access" | "closed_or_unknown";

export type SortOption = "relevance" | "date_desc" | "date_asc" | "citations_desc";

export interface AuthorInfo {
  name: string;
  affiliation?: string;
  orcid?: string;
}

export interface SourceRecordRef {
  source: SourceId;
  url: string;
  nativeId: string;
}

export interface AcademicPaper {
  id: string;
  title: string;
  authors: AuthorInfo[];
  year: number | null;
  publishedDate: string | null;
  venue: string | null;
  abstract: string | null;
  doi: string | null;
  pmid: string | null;
  pmcid: string | null;
  arxivId: string | null;
  url: string;
  pdfUrl: string | null;
  source: SourceId;
  sources: SourceId[];
  sourceRecords: SourceRecordRef[];
  publicationType: PublicationType;
  peerReviewStatus: PeerReviewStatus;
  peerReviewNote: string;
  openAccessStatus: OpenAccessStatus;
  citationCount: number | null;
  fields: string[];
  relevanceScore: number;
}

export type SourceExecutionStatus =
  | "ok"
  | "error"
  | "timeout"
  | "rate_limited"
  | "not_configured"
  | "skipped";

export interface SourceStatusReport {
  source: SourceId;
  name: string;
  status: SourceExecutionStatus;
  count: number;
  latencyMs: number;
  message?: string;
}

export interface SearchFilters {
  yearFrom?: number;
  yearTo?: number;
  field?: string;
  publicationType?: PublicationType | "all";
  sources?: SourceId[];
  openAccessOnly?: boolean;
  peerReviewedOnly?: boolean;
  sort?: SortOption;
}

export interface SearchQueryInput {
  query: string;
  mode: SearchMode;
  page: number;
  pageSize: number;
  filters: SearchFilters;
}

export interface SearchFacets {
  years: { year: number; count: number }[];
  fields: { field: string; count: number }[];
  publicationTypes: { type: PublicationType; count: number }[];
  sources: { source: SourceId; count: number }[];
}

export interface SearchResponse {
  query: string;
  effectiveMode: SearchMode;
  page: number;
  pageSize: number;
  totalResults: number;
  hasMore: boolean;
  cached: boolean;
  tookMs: number;
  results: AcademicPaper[];
  sourceStatuses: SourceStatusReport[];
  facets: SearchFacets;
}
