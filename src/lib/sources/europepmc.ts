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

interface EuropePmcResult {
  id?: string;
  source?: string;
  pmid?: string;
  pmcid?: string;
  doi?: string;
  title?: string;
  authorString?: string;
  authorList?: {
    author?: Array<{
      fullName?: string;
      firstName?: string;
      lastName?: string;
      affiliation?: string;
    }>;
  };
  journalInfo?: {
    journal?: { title?: string };
    yearOfPublication?: number;
    printPublicationDate?: string;
  };
  bookOrReportDetails?: {
    publisher?: string;
  };
  pubYear?: string;
  firstPublicationDate?: string;
  pubTypeList?: { pubType?: string[] };
  abstractText?: string;
  isOpenAccess?: string;
  citedByCount?: number;
  fullTextUrlList?: {
    fullTextUrl?: Array<{
      url?: string;
      documentStyle?: string;
      availability?: string;
    }>;
  };
  meshHeadingList?: {
    meshHeading?: Array<{ descriptorName?: string }>;
  };
}

function classifyEuropePmc(item: EuropePmcResult): {
  publicationType: PublicationType;
  peerReviewStatus: PeerReviewStatus;
  peerReviewNote: string;
} {
  const types = (item.pubTypeList?.pubType ?? []).map((t) => t.toLowerCase());
  const isPreprint =
    item.source === "PPR" || types.some((t) => t.includes("preprint"));

  if (isPreprint) {
    return {
      publicationType: "preprint",
      peerReviewStatus: "preprint",
      peerReviewNote: "Preprint indexed in Europe PMC (PPR) — not peer-reviewed.",
    };
  }

  let publicationType: PublicationType = "journal-article";
  if (types.some((t) => t.includes("review"))) {
    publicationType = "review";
  } else if (types.some((t) => t.includes("congress") || t.includes("meeting"))) {
    publicationType = "conference-paper";
  }

  const isMedlineOrPmc = item.source === "MED" || item.source === "PMC";
  if (isMedlineOrPmc && types.some((t) => t.includes("journal article") || t.includes("review") || t.includes("clinical trial"))) {
    return {
      publicationType,
      peerReviewStatus: "verified_peer_reviewed",
      peerReviewNote: `MEDLINE / PMC peer-reviewed biomedical literature (${item.source}).`,
    };
  }

  return {
    publicationType,
    peerReviewStatus: "unverified",
    peerReviewNote: `Indexed in Europe PMC (${item.source || "unknown"}) — peer-review status not explicitly verified.`,
  };
}

function normalizeEuropePmc(item: EuropePmcResult): AcademicPaper | null {
  const title = cleanAcademicText(item.title);
  if (!title || !item.id) return null;

  const doi = normalizeDoi(item.doi);
  const pmid = item.pmid?.trim() || null;
  const pmcid = item.pmcid?.trim() || null;

  const landingUrl =
    (doi ? `https://doi.org/${doi}` : null) ||
    `https://europepmc.org/article/${encodeURIComponent(item.source || "MED")}/${encodeURIComponent(item.id)}`;

  const isOa = item.isOpenAccess === "Y" || Boolean(pmcid);
  const fullTextUrls = item.fullTextUrlList?.fullTextUrl ?? [];
  const pdfEntry = fullTextUrls.find(
    (u) =>
      u.documentStyle === "pdf" &&
      (u.availability === "Open access" || u.availability === "Free")
  );
  const pdfUrl =
    sanitizeExternalUrl(pdfEntry?.url) ||
    (pmcid
      ? `https://europepmc.org/articles/${encodeURIComponent(pmcid)}?pdf=render`
      : null);

  const authors =
    item.authorList?.author?.slice(0, 12).map((a) => ({
      name:
        cleanAcademicText(a.fullName) ||
        cleanAcademicText([a.firstName, a.lastName].filter(Boolean).join(" ")) ||
        "Unknown",
      affiliation: cleanAcademicText(a.affiliation) || undefined,
    })) ??
    (item.authorString
      ? item.authorString
          .split(",")
          .slice(0, 12)
          .map((n) => ({ name: n.trim() }))
          .filter((a) => a.name.length > 0)
      : []);

  const { publicationType, peerReviewStatus, peerReviewNote } =
    classifyEuropePmc(item);

  const year =
    parseValidYear(item.pubYear) ??
    parseValidYear(item.journalInfo?.yearOfPublication);

  const venue =
    cleanAcademicText(item.journalInfo?.journal?.title) ||
    cleanAcademicText(item.bookOrReportDetails?.publisher) ||
    (item.source === "PPR" ? "Preprint Server (via Europe PMC)" : null);

  const fields = (item.meshHeadingList?.meshHeading ?? [])
    .map((m) => cleanAcademicText(m.descriptorName))
    .filter((m): m is string => Boolean(m))
    .slice(0, 5);

  return {
    id: doi
      ? `doi:${doi}`
      : pmid
        ? `pmid:${pmid}`
        : `europepmc:${item.source || "MED"}:${item.id}`,
    title,
    authors: authors.filter((a) => a.name !== "Unknown"),
    year,
    publishedDate:
      item.firstPublicationDate ||
      item.journalInfo?.printPublicationDate ||
      (year ? String(year) : null),
    venue,
    abstract: cleanAcademicText(item.abstractText),
    doi,
    pmid,
    pmcid,
    arxivId: null,
    url: landingUrl,
    pdfUrl: isOa ? pdfUrl : null,
    source: "europepmc",
    sources: ["europepmc"],
    sourceRecords: [
      {
        source: "europepmc",
        url: `https://europepmc.org/article/${encodeURIComponent(item.source || "MED")}/${encodeURIComponent(item.id)}`,
        nativeId: item.id,
      },
    ],
    publicationType,
    peerReviewStatus,
    peerReviewNote,
    openAccessStatus: isOa ? "open_access" : "closed_or_unknown",
    citationCount:
      typeof item.citedByCount === "number" ? item.citedByCount : null,
    fields,
    relevanceScore: 0,
  };
}

export async function searchEuropePmc(
  input: SearchQueryInput,
  detectedDoi: string | null
): Promise<AcademicPaper[]> {
  let queryExpr = "";
  const sanitized = input.query.replace(/["()]/g, " ").trim();

  if (input.mode === "doi" || detectedDoi) {
    const doi = detectedDoi || normalizeDoi(input.query);
    if (!doi) return [];
    queryExpr = `DOI:"${doi}"`;
  } else if (input.mode === "title") {
    queryExpr = `TITLE:"${sanitized}"`;
  } else if (input.mode === "author") {
    queryExpr = `AUTH:"${sanitized}"`;
  } else if (input.mode === "institution") {
    queryExpr = `AFF:"${sanitized}"`;
  } else {
    queryExpr = sanitized;
  }

  const { yearFrom, yearTo, openAccessOnly, sort } = input.filters;
  if (yearFrom || yearTo) {
    const from = yearFrom || 1800;
    const to = yearTo || new Date().getFullYear() + 1;
    queryExpr += ` AND (PUB_YEAR:[${from} TO ${to}])`;
  }
  if (openAccessOnly) {
    queryExpr += " AND (OPEN_ACCESS:y)";
  }

  const params = new URLSearchParams({
    query: queryExpr,
    format: "json",
    resultType: "core",
    pageSize: String(Math.min(10, input.pageSize)),
    page: String(input.page),
  });

  if (sort === "date_desc") {
    params.set("sort_by", "P_PDATE_D desc");
  } else if (sort === "date_asc") {
    params.set("sort_by", "P_PDATE_D asc");
  } else if (sort === "citations_desc") {
    params.set("sort_by", "CITED desc");
  }

  const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?${params.toString()}`;
  const res = await fetchWithTimeout(url, {}, 10000);
  const data = (await res.json()) as {
    resultList?: { result?: EuropePmcResult[] };
  };

  return (data.resultList?.result ?? [])
    .map(normalizeEuropePmc)
    .filter((p): p is AcademicPaper => p !== null);
}
