import type {
  AcademicPaper,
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

export class SourceNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SourceNotConfiguredError";
  }
}

interface CoreWork {
  id?: string | number;
  doi?: string;
  title?: string;
  abstract?: string;
  yearPublished?: number;
  publishedDate?: string;
  documentType?: string;
  downloadUrl?: string;
  sourceFulltextUrls?: string[];
  links?: Array<{ type?: string; url?: string }>;
  authors?: Array<{ name?: string }>;
  publisher?: string;
  journals?: Array<{ title?: string }>;
  fieldOfStudy?: string;
}

function mapCoreType(docType?: string): PublicationType {
  const t = (docType || "").toLowerCase();
  if (t.includes("thesis") || t.includes("dissertation")) return "thesis";
  if (t.includes("conference")) return "conference-paper";
  if (t.includes("report")) return "report";
  if (t.includes("preprint")) return "preprint";
  if (t.includes("research") || t.includes("article")) return "journal-article";
  return "other";
}

function normalizeCoreWork(work: CoreWork): AcademicPaper | null {
  const title = cleanAcademicText(work.title);
  if (!title || work.id === undefined) return null;

  const doi = normalizeDoi(work.doi);
  const nativeId = String(work.id);
  const coreLanding = `https://core.ac.uk/works/${encodeURIComponent(nativeId)}`;

  const downloadUrl =
    sanitizeExternalUrl(work.downloadUrl) ||
    sanitizeExternalUrl(work.sourceFulltextUrls?.[0]) ||
    sanitizeExternalUrl(work.links?.find((l) => l.type === "download")?.url);

  const displayUrl =
    (doi ? `https://doi.org/${doi}` : null) ||
    sanitizeExternalUrl(work.links?.find((l) => l.type === "display")?.url) ||
    coreLanding;

  const publicationType = mapCoreType(work.documentType);
  const isPreprint = publicationType === "preprint";

  return {
    id: doi ? `doi:${doi}` : `core:${nativeId}`,
    title,
    authors: (work.authors ?? [])
      .slice(0, 12)
      .map((a) => ({ name: cleanAcademicText(a.name) || "" }))
      .filter((a) => a.name.length > 0),
    year: parseValidYear(work.yearPublished ?? work.publishedDate),
    publishedDate: work.publishedDate?.slice(0, 10) || null,
    venue:
      cleanAcademicText(work.journals?.[0]?.title) ||
      cleanAcademicText(work.publisher),
    abstract: cleanAcademicText(work.abstract),
    doi,
    pmid: null,
    pmcid: null,
    arxivId: null,
    url: displayUrl,
    pdfUrl: downloadUrl,
    source: "core",
    sources: ["core"],
    sourceRecords: [
      {
        source: "core",
        url: coreLanding,
        nativeId,
      },
    ],
    publicationType,
    peerReviewStatus: isPreprint ? "preprint" : "unverified",
    peerReviewNote: isPreprint
      ? "Preprint repository item in CORE — not peer-reviewed."
      : "Open-access repository record from CORE; peer review depends on originating university/journal.",
    openAccessStatus: downloadUrl ? "open_access" : "closed_or_unknown",
    citationCount: null,
    fields: work.fieldOfStudy ? [work.fieldOfStudy] : [],
    relevanceScore: 0,
  };
}

export async function searchCore(
  input: SearchQueryInput,
  detectedDoi: string | null
): Promise<AcademicPaper[]> {
  const apiKey = process.env.CORE_API_KEY?.trim();
  if (!apiKey) {
    throw new SourceNotConfiguredError(
      "CORE_API_KEY is not configured. Add a free CORE API key in .env to enable CORE repository search."
    );
  }

  let q = input.query;
  if (input.mode === "doi" || detectedDoi) {
    const doi = detectedDoi || normalizeDoi(input.query);
    if (!doi) return [];
    q = `doi:"${doi}"`;
  } else if (input.mode === "title") {
    q = `title:"${input.query}"`;
  } else if (input.mode === "author") {
    q = `authors:"${input.query}"`;
  }

  const limit = Math.min(15, input.pageSize);
  const offset = (input.page - 1) * limit;

  const params = new URLSearchParams({
    q,
    limit: String(limit),
    offset: String(offset),
  });

  const url = `https://api.core.ac.uk/v3/search/works?${params.toString()}`;
  const res = await fetchWithTimeout(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });
  const data = (await res.json()) as { results?: CoreWork[] };

  return (data.results ?? [])
    .map(normalizeCoreWork)
    .filter((p): p is AcademicPaper => p !== null);
}
