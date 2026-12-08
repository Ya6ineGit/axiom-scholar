import { XMLParser } from "fast-xml-parser";
import type { AcademicPaper, SearchQueryInput } from "@/types/academic";
import { fetchWithTimeout } from "@/lib/utils/fetchWithTimeout";
import {
  cleanAcademicText,
  normalizeArxivId,
  normalizeDoi,
  parseValidYear,
  sanitizeExternalUrl,
} from "@/lib/utils/text";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  isArray: (name) => ["entry", "author", "link", "category"].includes(name),
});

interface ArxivEntry {
  id?: string;
  title?: string;
  summary?: string;
  published?: string;
  updated?: string;
  author?: Array<{ name?: string; "arxiv:affiliation"?: string }>;
  link?: Array<{
    "@_href"?: string;
    "@_rel"?: string;
    "@_title"?: string;
    "@_type"?: string;
  }>;
  category?: Array<{ "@_term"?: string }>;
  "arxiv:doi"?: string | { "#text"?: string };
  "arxiv:journal_ref"?: string | { "#text"?: string };
}

function textVal(v: unknown): string | null {
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && "#text" in v) {
    const t = (v as { "#text"?: unknown })["#text"];
    return typeof t === "string" ? t : null;
  }
  return null;
}

function normalizeArxivEntry(entry: ArxivEntry): AcademicPaper | null {
  const title = cleanAcademicText(entry.title);
  if (!title || !entry.id) return null;

  const arxivId = normalizeArxivId(entry.id);
  const doi = normalizeDoi(textVal(entry["arxiv:doi"]));
  const journalRef = cleanAcademicText(textVal(entry["arxiv:journal_ref"]));

  const absUrl =
    sanitizeExternalUrl(
      entry.link?.find((l) => l["@_rel"] === "alternate")?.["@_href"]
    ) ||
    sanitizeExternalUrl(entry.id) ||
    (arxivId ? `https://arxiv.org/abs/${arxivId}` : null);

  if (!absUrl) return null;

  const pdfUrl =
    sanitizeExternalUrl(
      entry.link?.find((l) => l["@_title"] === "pdf")?.["@_href"]
    ) || (arxivId ? `https://arxiv.org/pdf/${arxivId}` : null);

  const publishedDate = entry.published?.slice(0, 10) || null;
  const year = parseValidYear(publishedDate);

  const authors = (entry.author ?? [])
    .slice(0, 12)
    .map((a) => ({
      name: cleanAcademicText(a.name) || "",
      affiliation: cleanAcademicText(a["arxiv:affiliation"]) || undefined,
    }))
    .filter((a) => a.name.length > 0);

  const categories = (entry.category ?? [])
    .map((c) => c["@_term"])
    .filter((t): t is string => Boolean(t))
    .slice(0, 4);

  return {
    id: doi ? `doi:${doi}` : arxivId ? `arxiv:${arxivId}` : `arxiv:${title}`,
    title,
    authors,
    year,
    publishedDate,
    venue: journalRef ? `arXiv (${journalRef})` : "arXiv Preprint Repository",
    abstract: cleanAcademicText(entry.summary),
    doi,
    pmid: null,
    pmcid: null,
    arxivId,
    url: absUrl,
    pdfUrl,
    source: "arxiv",
    sources: ["arxiv"],
    sourceRecords: [
      {
        source: "arxiv",
        url: absUrl,
        nativeId: arxivId || entry.id,
      },
    ],
    publicationType: "preprint",
    peerReviewStatus: "preprint",
    peerReviewNote: journalRef
      ? `arXiv preprint (journal ref listed: ${journalRef}; arXiv deposit itself is not peer-reviewed).`
      : "arXiv preprint — moderated repository, not peer-reviewed.",
    openAccessStatus: "open_access",
    citationCount: null,
    fields: categories,
    relevanceScore: 0,
  };
}

export async function searchArxiv(
  input: SearchQueryInput,
  detectedDoi: string | null
): Promise<AcademicPaper[]> {
  const cleanTerms = input.query
    .replace(/["()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6);

  if (cleanTerms.length === 0) return [];

  let searchQuery: string;
  if (input.mode === "doi" || detectedDoi) {
    const doi = detectedDoi || normalizeDoi(input.query);
    if (!doi) return [];
    searchQuery = `all:"${doi}"`;
  } else if (input.mode === "title") {
    searchQuery = cleanTerms.map((t) => `ti:${t}`).join(" AND ");
  } else if (input.mode === "author") {
    searchQuery = `au:"${cleanTerms.join(" ")}"`;
  } else {
    searchQuery = cleanTerms.map((t) => `all:${t}`).join(" AND ");
  }

  const limit = Math.min(15, input.pageSize);
  const start = (input.page - 1) * limit;

  const params = new URLSearchParams({
    search_query: searchQuery,
    start: String(start),
    max_results: String(limit),
    sortBy:
      input.filters.sort === "date_desc" || input.filters.sort === "date_asc"
        ? "submittedDate"
        : "relevance",
    sortOrder: input.filters.sort === "date_asc" ? "ascending" : "descending",
  });

  const url = `https://export.arxiv.org/api/query?${params.toString()}`;
  const res = await fetchWithTimeout(url);
  const xmlText = await res.text();
  const parsed = xmlParser.parse(xmlText) as {
    feed?: { entry?: ArxivEntry[] };
  };

  return (parsed.feed?.entry ?? [])
    .map(normalizeArxivEntry)
    .filter((p): p is AcademicPaper => p !== null);
}
