import type {
  AcademicPaper,
  PeerReviewStatus,
  PublicationType,
  SearchQueryInput,
} from "@/types/academic";
import { fetchWithTimeout } from "@/lib/utils/fetchWithTimeout";
import {
  cleanAcademicText,
  normalizeArxivId,
  normalizeDoi,
  parseValidYear,
  sanitizeExternalUrl,
} from "@/lib/utils/text";

const S2_FIELDS =
  "paperId,externalIds,url,title,abstract,venue,publicationVenue,year,citationCount,isOpenAccess,openAccessPdf,fieldsOfStudy,publicationTypes,publicationDate,authors";

interface S2Paper {
  paperId?: string;
  externalIds?: {
    DOI?: string;
    ArXiv?: string;
    PubMed?: string;
    PubMedCentral?: string;
  };
  url?: string;
  title?: string;
  abstract?: string;
  venue?: string;
  publicationVenue?: {
    name?: string;
    type?: string;
  };
  year?: number;
  citationCount?: number;
  isOpenAccess?: boolean;
  openAccessPdf?: { url?: string };
  fieldsOfStudy?: string[];
  publicationTypes?: string[];
  publicationDate?: string;
  authors?: Array<{ name?: string }>;
}

function mapS2Type(
  pubTypes?: string[],
  venue?: string | null,
  hasArxiv?: boolean
): { publicationType: PublicationType; isPreprint: boolean } {
  const types = (pubTypes ?? []).map((t) => t.toLowerCase());
  const venueLower = (venue || "").toLowerCase();

  const isPreprint =
    Boolean(hasArxiv && !types.includes("journalarticle") && !types.includes("conference")) ||
    venueLower.includes("arxiv") ||
    venueLower.includes("biorxiv") ||
    venueLower.includes("medrxiv") ||
    types.includes("preprint");

  if (isPreprint) {
    return { publicationType: "preprint", isPreprint: true };
  }
  if (types.includes("review")) {
    return { publicationType: "review", isPreprint: false };
  }
  if (types.includes("conference")) {
    return { publicationType: "conference-paper", isPreprint: false };
  }
  if (types.includes("journalarticle")) {
    return { publicationType: "journal-article", isPreprint: false };
  }
  return { publicationType: "other", isPreprint: false };
}

function normalizeS2Paper(paper: S2Paper): AcademicPaper | null {
  const title = cleanAcademicText(paper.title);
  if (!title || !paper.paperId) return null;

  const doi = normalizeDoi(paper.externalIds?.DOI);
  const arxivId = normalizeArxivId(paper.externalIds?.ArXiv);
  const pmid = paper.externalIds?.PubMed?.trim() || null;
  const pmcid = paper.externalIds?.PubMedCentral?.trim() || null;

  const venue = cleanAcademicText(
    paper.publicationVenue?.name || paper.venue
  );
  const { publicationType, isPreprint } = mapS2Type(
    paper.publicationTypes,
    venue,
    Boolean(arxivId)
  );

  const peerReviewStatus: PeerReviewStatus = isPreprint
    ? "preprint"
    : "unverified";
  const peerReviewNote = isPreprint
    ? "Preprint record in Semantic Scholar — not peer-reviewed."
    : "Semantic Scholar metadata; peer review is not independently attested without journal-index corroboration.";

  const s2Url =
    sanitizeExternalUrl(paper.url) ||
    `https://www.semanticscholar.org/paper/${encodeURIComponent(paper.paperId)}`;
  const url = doi ? `https://doi.org/${doi}` : s2Url;
  const isOa = Boolean(paper.isOpenAccess || paper.openAccessPdf?.url);
  const pdfUrl = isOa ? sanitizeExternalUrl(paper.openAccessPdf?.url) : null;

  return {
    id: doi
      ? `doi:${doi}`
      : pmid
        ? `pmid:${pmid}`
        : arxivId
          ? `arxiv:${arxivId}`
          : `semanticscholar:${paper.paperId}`,
    title,
    authors: (paper.authors ?? [])
      .slice(0, 12)
      .map((a) => ({ name: cleanAcademicText(a.name) || "" }))
      .filter((a) => a.name.length > 0),
    year: parseValidYear(paper.year),
    publishedDate: paper.publicationDate || (paper.year ? String(paper.year) : null),
    venue,
    abstract: cleanAcademicText(paper.abstract),
    doi,
    pmid,
    pmcid,
    arxivId,
    url,
    pdfUrl,
    source: "semanticscholar",
    sources: ["semanticscholar"],
    sourceRecords: [
      {
        source: "semanticscholar",
        url: s2Url,
        nativeId: paper.paperId,
      },
    ],
    publicationType,
    peerReviewStatus,
    peerReviewNote,
    openAccessStatus: isOa ? "open_access" : "closed_or_unknown",
    citationCount:
      typeof paper.citationCount === "number" ? paper.citationCount : null,
    fields: (paper.fieldsOfStudy ?? []).slice(0, 5),
    relevanceScore: 0,
  };
}

export async function searchSemanticScholar(
  input: SearchQueryInput,
  detectedDoi: string | null
): Promise<AcademicPaper[]> {
  const apiKey = process.env.SEMANTIC_SCHOLAR_API_KEY?.trim();
  const headers: Record<string, string> = {};
  if (apiKey) headers["x-api-key"] = apiKey;

  if (input.mode === "doi" || detectedDoi) {
    const doi = detectedDoi || normalizeDoi(input.query);
    if (!doi) return [];
    try {
      const url = `https://api.semanticscholar.org/graph/v1/paper/DOI:${encodeURIComponent(doi)}?fields=${S2_FIELDS}`;
      const res = await fetchWithTimeout(url, { headers });
      const paper = (await res.json()) as S2Paper;
      const normalized = normalizeS2Paper(paper);
      return normalized ? [normalized] : [];
    } catch {
      return [];
    }
  }

  const limit = Math.min(15, input.pageSize);
  const offset = (input.page - 1) * limit;
  const params = new URLSearchParams({
    query: input.query,
    limit: String(limit),
    offset: String(offset),
    fields: S2_FIELDS,
  });

  if (input.filters.yearFrom || input.filters.yearTo) {
    const from = input.filters.yearFrom ?? "";
    const to = input.filters.yearTo ?? "";
    params.set("year", `${from}-${to}`);
  }
  if (input.filters.openAccessOnly) {
    params.set("openAccessPdf", "");
  }

  const url = `https://api.semanticscholar.org/graph/v1/paper/search?${params.toString()}`;
  const res = await fetchWithTimeout(url, { headers });
  const data = (await res.json()) as { data?: S2Paper[] };

  return (data.data ?? [])
    .map(normalizeS2Paper)
    .filter((p): p is AcademicPaper => p !== null);
}
