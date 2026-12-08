import type {
  AcademicPaper,
  PeerReviewStatus,
  PublicationType,
  SearchQueryInput,
} from "@/types/academic";
import { fetchWithTimeout } from "@/lib/utils/fetchWithTimeout";
import {
  cleanAcademicText,
  normalizeDoi,
  parseValidYear,
  reconstructInvertedIndex,
  sanitizeExternalUrl,
} from "@/lib/utils/text";

interface OpenAlexWork {
  id?: string;
  doi?: string;
  title?: string;
  display_name?: string;
  publication_year?: number;
  publication_date?: string;
  type?: string;
  cited_by_count?: number;
  abstract_inverted_index?: Record<string, number[]>;
  primary_location?: {
    is_oa?: boolean;
    landing_page_url?: string;
    pdf_url?: string;
    source?: {
      display_name?: string;
      type?: string;
      is_in_doaj?: boolean;
    };
  };
  open_access?: {
    is_oa?: boolean;
    oa_url?: string;
  };
  authorships?: Array<{
    author?: {
      display_name?: string;
      orcid?: string;
    };
    institutions?: Array<{
      display_name?: string;
    }>;
  }>;
  topics?: Array<{ display_name?: string }>;
  concepts?: Array<{ display_name?: string }>;
}

const PREPRINT_VENUES = ["arxiv", "biorxiv", "medrxiv", "chemrxiv", "ssrn", "research square", "preprints.org"];

function mapOpenAlexType(type?: string): PublicationType {
  switch (type) {
    case "article":
      return "journal-article";
    case "preprint":
    case "posted-content":
      return "preprint";
    case "proceedings-article":
      return "conference-paper";
    case "review":
      return "review";
    case "book-chapter":
      return "book-chapter";
    case "dissertation":
      return "thesis";
    case "report":
      return "report";
    default:
      return "other";
  }
}

function normalizeOpenAlexWork(work: OpenAlexWork): AcademicPaper | null {
  const title = cleanAcademicText(work.title || work.display_name);
  if (!title) return null;

  const doi = normalizeDoi(work.doi);
  const nativeId = work.id?.replace("https://openalex.org/", "") || title;
  const venue = cleanAcademicText(work.primary_location?.source?.display_name);
  const venueLower = (venue || "").toLowerCase();
  const sourceType = work.primary_location?.source?.type;
  const isInDoaj = Boolean(work.primary_location?.source?.is_in_doaj);

  let publicationType = mapOpenAlexType(work.type);
  const looksLikePreprint =
    publicationType === "preprint" ||
    sourceType === "repository" ||
    PREPRINT_VENUES.some((p) => venueLower.includes(p));

  if (looksLikePreprint && publicationType === "journal-article") {
    publicationType = "preprint";
  }

  let peerReviewStatus: PeerReviewStatus = "unverified";
  let peerReviewNote =
    "OpenAlex metadata — peer review is not independently verified unless corroborated by a vetted index.";

  if (looksLikePreprint) {
    peerReviewStatus = "preprint";
    peerReviewNote = "Preprint / repository record — not peer-reviewed.";
  } else if (isInDoaj) {
    peerReviewStatus = "verified_peer_reviewed";
    peerReviewNote = "Published in a DOAJ-indexed peer-reviewed open-access journal.";
  }

  const landingUrl =
    sanitizeExternalUrl(work.primary_location?.landing_page_url) ||
    (doi ? `https://doi.org/${doi}` : null) ||
    sanitizeExternalUrl(work.id);

  if (!landingUrl) return null;

  const isOa = Boolean(work.open_access?.is_oa || work.primary_location?.is_oa);
  const pdfUrl = isOa
    ? sanitizeExternalUrl(work.primary_location?.pdf_url) ||
      sanitizeExternalUrl(work.open_access?.oa_url)
    : null;

  const authors = (work.authorships ?? [])
    .slice(0, 12)
    .map((a) => ({
      name: cleanAcademicText(a.author?.display_name) || "Unknown Author",
      affiliation: cleanAcademicText(a.institutions?.[0]?.display_name) || undefined,
      orcid: a.author?.orcid || undefined,
    }))
    .filter((a) => a.name !== "Unknown Author");

  const fields = Array.from(
    new Set(
      [
        ...(work.topics ?? []).map((t) => cleanAcademicText(t.display_name)),
        ...(work.concepts ?? []).slice(0, 4).map((c) => cleanAcademicText(c.display_name)),
      ].filter((f): f is string => Boolean(f))
    )
  ).slice(0, 5);

  return {
    id: doi ? `doi:${doi}` : `openalex:${nativeId}`,
    title,
    authors,
    year: parseValidYear(work.publication_year),
    publishedDate: work.publication_date || null,
    venue,
    abstract: reconstructInvertedIndex(work.abstract_inverted_index),
    doi,
    pmid: null,
    pmcid: null,
    arxivId: null,
    url: doi ? `https://doi.org/${doi}` : landingUrl,
    pdfUrl,
    source: "openalex",
    sources: ["openalex"],
    sourceRecords: [
      {
        source: "openalex",
        url: sanitizeExternalUrl(work.id) || landingUrl,
        nativeId,
      },
    ],
    publicationType,
    peerReviewStatus,
    peerReviewNote,
    openAccessStatus: isOa ? "open_access" : "closed_or_unknown",
    citationCount:
      typeof work.cited_by_count === "number" ? work.cited_by_count : null,
    fields,
    relevanceScore: 0,
  };
}

export async function searchOpenAlex(
  input: SearchQueryInput,
  detectedDoi: string | null
): Promise<AcademicPaper[]> {
  const email = process.env.OPENALEX_EMAIL?.trim();
  const limit = Math.min(25, input.pageSize);

  // Direct DOI lookup
  if (input.mode === "doi" || detectedDoi) {
    const doi = detectedDoi || normalizeDoi(input.query);
    if (!doi) return [];
    const params = new URLSearchParams();
    if (email) params.set("mailto", email);
    const qs = params.toString();
    const url = `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}${qs ? `?${qs}` : ""}`;
    try {
      const res = await fetchWithTimeout(url);
      const data = (await res.json()) as OpenAlexWork;
      const paper = normalizeOpenAlexWork(data);
      return paper ? [paper] : [];
    } catch {
      return [];
    }
  }

  const params = new URLSearchParams();
  params.set("per-page", String(limit));
  params.set("page", String(input.page));
  if (email) params.set("mailto", email);

  const filters: string[] = [];
  const cleanQ = input.query.replace(/[,:]/g, " ").trim();

  if (input.mode === "title") {
    filters.push(`title.search:${cleanQ}`);
  } else if (input.mode === "author") {
    filters.push(`raw_author_name.search:${cleanQ}`);
  } else if (input.mode === "institution") {
    filters.push(`raw_affiliation_strings.search:${cleanQ}`);
  } else {
    params.set("search", input.query);
  }

  const { yearFrom, yearTo, openAccessOnly, sort } = input.filters;
  if (yearFrom && yearTo) {
    filters.push(`publication_year:${yearFrom}-${yearTo}`);
  } else if (yearFrom) {
    filters.push(`publication_year:>${yearFrom - 1}`);
  } else if (yearTo) {
    filters.push(`publication_year:<${yearTo + 1}`);
  }

  if (openAccessOnly) {
    filters.push("is_oa:true");
  }

  if (filters.length > 0) {
    params.set("filter", filters.join(","));
  }

  if (sort === "date_desc") {
    params.set("sort", "publication_date:desc");
  } else if (sort === "date_asc") {
    params.set("sort", "publication_date:asc");
  } else if (sort === "citations_desc") {
    params.set("sort", "cited_by_count:desc");
  } else if (params.has("search")) {
    params.set("sort", "relevance_score:desc");
  }

  const url = `https://api.openalex.org/works?${params.toString()}`;
  const res = await fetchWithTimeout(url);
  const data = (await res.json()) as { results?: OpenAlexWork[] };

  return (data.results ?? [])
    .map(normalizeOpenAlexWork)
    .filter((p): p is AcademicPaper => p !== null);
}
