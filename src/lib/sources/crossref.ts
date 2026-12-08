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
  sanitizeExternalUrl,
} from "@/lib/utils/text";

interface CrossrefWork {
  DOI?: string;
  URL?: string;
  title?: string[];
  "container-title"?: string[];
  abstract?: string;
  type?: string;
  subtype?: string;
  "is-referenced-by-count"?: number;
  subject?: string[];
  author?: Array<{
    given?: string;
    family?: string;
    name?: string;
    ORCID?: string;
    affiliation?: Array<{ name?: string }>;
  }>;
  published?: { "date-parts"?: number[][] };
  "published-print"?: { "date-parts"?: number[][] };
  "published-online"?: { "date-parts"?: number[][] };
  issued?: { "date-parts"?: number[][] };
  link?: Array<{
    URL?: string;
    "content-type"?: string;
    "intended-application"?: string;
  }>;
  license?: Array<{ URL?: string }>;
}

function mapCrossrefType(type?: string, subtype?: string): PublicationType {
  if (type === "posted-content" || subtype === "preprint") return "preprint";
  switch (type) {
    case "journal-article":
      return "journal-article";
    case "proceedings-article":
      return "conference-paper";
    case "book-chapter":
    case "monograph":
      return "book-chapter";
    case "dissertation":
      return "thesis";
    case "report":
      return "report";
    default:
      return "other";
  }
}

function extractDateParts(work: CrossrefWork): {
  year: number | null;
  isoDate: string | null;
} {
  const parts =
    work.published?.["date-parts"]?.[0] ||
    work["published-online"]?.["date-parts"]?.[0] ||
    work["published-print"]?.["date-parts"]?.[0] ||
    work.issued?.["date-parts"]?.[0];

  if (!parts || parts.length === 0) return { year: null, isoDate: null };
  const year = parseValidYear(parts[0]);
  if (!year) return { year: null, isoDate: null };

  const month = parts[1] ? String(parts[1]).padStart(2, "0") : null;
  const day = parts[2] ? String(parts[2]).padStart(2, "0") : null;
  const isoDate =
    month && day ? `${year}-${month}-${day}` : month ? `${year}-${month}` : `${year}`;

  return { year, isoDate };
}

function normalizeCrossrefWork(work: CrossrefWork): AcademicPaper | null {
  const title = cleanAcademicText(work.title?.[0]);
  const doi = normalizeDoi(work.DOI);
  if (!title) return null;

  const url =
    (doi ? `https://doi.org/${doi}` : null) || sanitizeExternalUrl(work.URL);
  if (!url) return null;

  const pubType = mapCrossrefType(work.type, work.subtype);
  const venue = cleanAcademicText(work["container-title"]?.[0]);
  const venueLower = (venue || "").toLowerCase();
  const isPreprint =
    pubType === "preprint" ||
    venueLower.includes("arxiv") ||
    venueLower.includes("biorxiv") ||
    venueLower.includes("medrxiv") ||
    venueLower.includes("chemrxiv") ||
    venueLower.includes("ssrn");

  const peerReviewStatus: PeerReviewStatus = isPreprint
    ? "preprint"
    : "unverified";
  const peerReviewNote = isPreprint
    ? "Posted content / preprint registered with Crossref — not peer-reviewed."
    : "Publisher-registered Crossref DOI metadata; peer review is not explicitly attested in Crossref metadata.";

  const { year, isoDate } = extractDateParts(work);

  const authors = (work.author ?? [])
    .slice(0, 12)
    .map((a) => {
      const fullName = a.name
        ? cleanAcademicText(a.name)
        : cleanAcademicText([a.given, a.family].filter(Boolean).join(" "));
      return {
        name: fullName || "",
        affiliation: cleanAcademicText(a.affiliation?.[0]?.name) || undefined,
        orcid: a.ORCID || undefined,
      };
    })
    .filter((a) => a.name.length > 0);

  // Only treat as open access if Crossref provides a Creative Commons or open license and PDF link
  const hasOpenLicense = (work.license ?? []).some((l) =>
    /creativecommons\.org|opensource\.org/i.test(l.URL || "")
  );
  const pdfLink = (work.link ?? []).find(
    (l) =>
      l["content-type"] === "application/pdf" &&
      (l["intended-application"] === "text-mining" ||
        l["intended-application"] === "similarity-checking" ||
        hasOpenLicense)
  );
  const verifiedPdf =
    hasOpenLicense && pdfLink?.URL ? sanitizeExternalUrl(pdfLink.URL) : null;

  return {
    id: doi ? `doi:${doi}` : `crossref:${title.slice(0, 40)}`,
    title,
    authors,
    year,
    publishedDate: isoDate,
    venue,
    abstract: cleanAcademicText(work.abstract),
    doi,
    pmid: null,
    pmcid: null,
    arxivId: null,
    url,
    pdfUrl: verifiedPdf,
    source: "crossref",
    sources: ["crossref"],
    sourceRecords: [
      {
        source: "crossref",
        url,
        nativeId: doi || title,
      },
    ],
    publicationType: isPreprint ? "preprint" : pubType,
    peerReviewStatus,
    peerReviewNote,
    openAccessStatus: hasOpenLicense ? "open_access" : "closed_or_unknown",
    citationCount:
      typeof work["is-referenced-by-count"] === "number"
        ? work["is-referenced-by-count"]
        : null,
    fields: (work.subject ?? []).slice(0, 4),
    relevanceScore: 0,
  };
}

export async function searchCrossref(
  input: SearchQueryInput,
  detectedDoi: string | null
): Promise<AcademicPaper[]> {
  if (input.mode === "doi" || detectedDoi) {
    const doi = detectedDoi || normalizeDoi(input.query);
    if (!doi) return [];
    try {
      const res = await fetchWithTimeout(
        `https://api.crossref.org/works/${encodeURIComponent(doi)}`
      );
      const data = (await res.json()) as { message?: CrossrefWork };
      const paper = data.message ? normalizeCrossrefWork(data.message) : null;
      return paper ? [paper] : [];
    } catch {
      return [];
    }
  }

  const limit = Math.min(20, input.pageSize);
  const offset = (input.page - 1) * limit;
  const params = new URLSearchParams();
  params.set("rows", String(limit));
  params.set("offset", String(offset));

  if (input.mode === "title") {
    params.set("query.title", input.query);
  } else if (input.mode === "author") {
    params.set("query.author", input.query);
  } else if (input.mode === "institution") {
    params.set("query.affiliation", input.query);
  } else {
    params.set("query.bibliographic", input.query);
  }

  const filters: string[] = [];
  if (input.filters.yearFrom) {
    filters.push(`from-pub-date:${input.filters.yearFrom}-01-01`);
  }
  if (input.filters.yearTo) {
    filters.push(`until-pub-date:${input.filters.yearTo}-12-31`);
  }
  if (filters.length > 0) {
    params.set("filter", filters.join(","));
  }

  if (input.filters.sort === "date_desc") {
    params.set("sort", "published");
    params.set("order", "desc");
  } else if (input.filters.sort === "date_asc") {
    params.set("sort", "published");
    params.set("order", "asc");
  } else if (input.filters.sort === "citations_desc") {
    params.set("sort", "is-referenced-by-count");
    params.set("order", "desc");
  } else {
    params.set("sort", "relevance");
  }

  const mailto = process.env.CROSSREF_MAILTO?.trim();
  if (mailto) params.set("mailto", mailto);

  const url = `https://api.crossref.org/works?${params.toString()}`;
  const res = await fetchWithTimeout(url);
  const data = (await res.json()) as {
    message?: { items?: CrossrefWork[] };
  };

  return (data.message?.items ?? [])
    .map(normalizeCrossrefWork)
    .filter((p): p is AcademicPaper => p !== null);
}
