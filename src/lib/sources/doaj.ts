import type { AcademicPaper, SearchQueryInput } from "@/types/academic";
import { fetchWithTimeout } from "@/lib/utils/fetchWithTimeout";
import {
  cleanAcademicText,
  normalizeDoi,
  parseValidYear,
  sanitizeExternalUrl,
} from "@/lib/utils/text";

interface DoajArticle {
  id?: string;
  bibjson?: {
    title?: string;
    abstract?: string;
    year?: string | number;
    month?: string | number;
    author?: Array<{
      name?: string;
      affiliation?: string;
      orcid_id?: string;
    }>;
    journal?: {
      title?: string;
      publisher?: string;
    };
    identifier?: Array<{
      type?: string;
      id?: string;
    }>;
    link?: Array<{
      url?: string;
      type?: string;
      content_type?: string;
    }>;
    subject?: Array<{
      term?: string;
    }>;
  };
}

function normalizeDoajArticle(item: DoajArticle): AcademicPaper | null {
  const b = item.bibjson;
  if (!b) return null;

  const title = cleanAcademicText(b.title);
  if (!title) return null;

  const doiId = b.identifier?.find((i) => i.type?.toLowerCase() === "doi")?.id;
  const doi = normalizeDoi(doiId);

  const fulltextLink = b.link?.find((l) => l.type === "fulltext")?.url;
  const pdfLink = b.link?.find((l) =>
    (l.content_type || "").toLowerCase().includes("pdf")
  )?.url;

  const doajRecordUrl = item.id
    ? `https://doaj.org/article/${encodeURIComponent(item.id)}`
    : null;

  const url =
    (doi ? `https://doi.org/${doi}` : null) ||
    sanitizeExternalUrl(fulltextLink) ||
    doajRecordUrl;

  if (!url) return null;

  const pdfUrl =
    sanitizeExternalUrl(pdfLink) ||
    (fulltextLink && fulltextLink.toLowerCase().endsWith(".pdf")
      ? sanitizeExternalUrl(fulltextLink)
      : null);

  const year = parseValidYear(b.year);
  const authors = (b.author ?? [])
    .slice(0, 12)
    .map((a) => ({
      name: cleanAcademicText(a.name) || "",
      affiliation: cleanAcademicText(a.affiliation) || undefined,
      orcid: a.orcid_id || undefined,
    }))
    .filter((a) => a.name.length > 0);

  const fields = (b.subject ?? [])
    .map((s) => cleanAcademicText(s.term))
    .filter((s): s is string => Boolean(s))
    .slice(0, 4);

  return {
    id: doi ? `doi:${doi}` : `doaj:${item.id || title}`,
    title,
    authors,
    year,
    publishedDate: year ? String(year) : null,
    venue: cleanAcademicText(b.journal?.title),
    abstract: cleanAcademicText(b.abstract),
    doi,
    pmid: null,
    pmcid: null,
    arxivId: null,
    url,
    pdfUrl,
    source: "doaj",
    sources: ["doaj"],
    sourceRecords: [
      {
        source: "doaj",
        url: doajRecordUrl || url,
        nativeId: item.id || doi || title,
      },
    ],
    publicationType: "journal-article",
    peerReviewStatus: "verified_peer_reviewed",
    peerReviewNote:
      "Indexed in DOAJ (Directory of Open Access Journals) — journal vetted for peer review.",
    openAccessStatus: "open_access",
    citationCount: null,
    fields,
    relevanceScore: 0,
  };
}

export async function searchDoaj(
  input: SearchQueryInput,
  detectedDoi: string | null
): Promise<AcademicPaper[]> {
  const sanitized = input.query.replace(/["/\\]/g, " ").trim();
  if (!sanitized) return [];

  let queryPath = sanitized;
  if (input.mode === "doi" || detectedDoi) {
    const doi = detectedDoi || normalizeDoi(input.query);
    if (!doi) return [];
    queryPath = `doi:"${doi}"`;
  } else if (input.mode === "title") {
    queryPath = `bibjson.title:"${sanitized}"`;
  } else if (input.mode === "author") {
    queryPath = `bibjson.author.name:"${sanitized}"`;
  } else if (input.mode === "institution") {
    queryPath = `bibjson.author.affiliation:"${sanitized}"`;
  }

  const limit = Math.min(15, input.pageSize);
  const params = new URLSearchParams({
    page: String(input.page),
    pageSize: String(limit),
  });

  if (input.filters.sort === "date_desc") {
    params.set("sort", "bibjson.year:desc");
  } else if (input.filters.sort === "date_asc") {
    params.set("sort", "bibjson.year:asc");
  }

  const url = `https://doaj.org/api/search/articles/${encodeURIComponent(queryPath)}?${params.toString()}`;
  const res = await fetchWithTimeout(url);
  const data = (await res.json()) as { results?: DoajArticle[] };

  return (data.results ?? [])
    .map(normalizeDoajArticle)
    .filter((p): p is AcademicPaper => p !== null);
}
