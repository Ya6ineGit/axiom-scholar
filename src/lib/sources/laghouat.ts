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

interface DSpaceMetadataValue {
  value?: string;
}

interface DSpaceItem {
  id?: string;
  uuid?: string;
  name?: string;
  handle?: string;
  metadata?: Record<string, DSpaceMetadataValue[]>;
}

interface DSpaceSearchObject {
  _embedded?: {
    indexableObject?: DSpaceItem;
  };
}

interface DSpaceSearchResponse {
  _embedded?: {
    searchResult?: {
      _embedded?: {
        objects?: DSpaceSearchObject[];
      };
    };
  };
}

function getMetaValues(
  metadata: Record<string, DSpaceMetadataValue[]> | undefined,
  key: string
): string[] {
  if (!metadata || !Array.isArray(metadata[key])) return [];
  return metadata[key]
    .map((m) => cleanAcademicText(m.value))
    .filter((v): v is string => Boolean(v));
}

function mapDSpaceType(types: string[]): PublicationType {
  const joined = types.join(" ").toLowerCase();
  if (
    joined.includes("thesis") ||
    joined.includes("dissertation") ||
    joined.includes("mémoire") ||
    joined.includes("these") ||
    joined.includes("master") ||
    joined.includes("doctor")
  ) {
    return "thesis";
  }
  if (joined.includes("conference") || joined.includes("proceeding")) {
    return "conference-paper";
  }
  if (joined.includes("report") || joined.includes("rapport")) {
    return "report";
  }
  if (joined.includes("preprint")) {
    return "preprint";
  }
  if (joined.includes("article") || joined.includes("journal")) {
    return "journal-article";
  }
  if (joined.includes("book") || joined.includes("chapter")) {
    return "book-chapter";
  }
  return "other";
}

function normalizeDSpaceItem(obj: DSpaceSearchObject): AcademicPaper | null {
  const item = obj._embedded?.indexableObject;
  if (!item) return null;

  const meta = item.metadata;
  const title =
    getMetaValues(meta, "dc.title")[0] || cleanAcademicText(item.name);
  if (!title) return null;

  const uuid = item.uuid || item.id;
  if (!uuid) return null;

  const itemUrl = `https://dspace.lagh-univ.dz/items/${encodeURIComponent(uuid)}`;
  const uriIdentifier = getMetaValues(meta, "dc.identifier.uri")[0];
  const doi =
    normalizeDoi(getMetaValues(meta, "dc.identifier.doi")[0]) ||
    normalizeDoi(uriIdentifier);

  const authors = getMetaValues(meta, "dc.contributor.author")
    .slice(0, 12)
    .map((name) => ({
      name,
      affiliation: "Université Amar Telidji de Laghouat",
    }));

  const issuedRaw = getMetaValues(meta, "dc.date.issued")[0] || null;
  const year = parseValidYear(issuedRaw);
  const abstract = getMetaValues(meta, "dc.description.abstract")[0] || null;
  const publisher =
    getMetaValues(meta, "dc.publisher")[0] ||
    "Université Amar Telidji de Laghouat (DSpace)";
  const subjects = getMetaValues(meta, "dc.subject").slice(0, 5);
  const types = getMetaValues(meta, "dc.type");
  const publicationType = mapDSpaceType(types);

  const canonicalUrl =
    (doi ? `https://doi.org/${doi}` : null) ||
    sanitizeExternalUrl(itemUrl) ||
    "https://dspace.lagh-univ.dz/";

  return {
    id: doi ? `doi:${doi}` : `laghouat:${uuid}`,
    title,
    authors,
    year,
    publishedDate: issuedRaw,
    venue: publisher,
    abstract,
    doi,
    pmid: null,
    pmcid: null,
    arxivId: null,
    url: canonicalUrl,
    pdfUrl: null,
    source: "laghouat",
    sources: ["laghouat"],
    sourceRecords: [
      {
        source: "laghouat",
        url: itemUrl,
        nativeId: item.handle || uuid,
      },
    ],
    publicationType,
    peerReviewStatus: publicationType === "preprint" ? "preprint" : "unverified",
    peerReviewNote:
      publicationType === "preprint"
        ? "Preprint record in Université Amar Telidji de Laghouat DSpace — not peer-reviewed."
        : "Institutional repository record from Université Amar Telidji de Laghouat (DSpace); peer-review status depends on the originating thesis or publication.",
    openAccessStatus: "open_access",
    citationCount: null,
    fields: subjects,
    relevanceScore: 0,
  };
}

export async function searchLaghouat(
  input: SearchQueryInput,
  detectedDoi: string | null
): Promise<AcademicPaper[]> {
  const cleanQ = input.query.trim();
  if (!cleanQ) return [];

  let queryExpr = cleanQ;
  if (input.mode === "doi" || detectedDoi) {
    const doi = detectedDoi || normalizeDoi(cleanQ);
    if (!doi) return [];
    queryExpr = doi;
  } else if (input.mode === "title") {
    queryExpr = `dc.title:(${cleanQ})`;
  } else if (input.mode === "author") {
    queryExpr = `dc.contributor.author:(${cleanQ})`;
  }

  const limit = Math.min(15, input.pageSize);
  const params = new URLSearchParams({
    query: queryExpr,
    dsoType: "ITEM",
    size: String(limit),
    page: String(Math.max(0, input.page - 1)),
  });

  if (input.filters.sort === "date_desc") {
    params.set("sort", "dc.date.issued,DESC");
  } else if (input.filters.sort === "date_asc") {
    params.set("sort", "dc.date.issued,ASC");
  } else {
    params.set("sort", "score,DESC");
  }

  const url = `https://dspace.lagh-univ.dz/server/api/discover/search/objects?${params.toString()}`;
  const res = await fetchWithTimeout(url, {}, 10000);
  const data = (await res.json()) as DSpaceSearchResponse;

  const objects =
    data._embedded?.searchResult?._embedded?.objects ?? [];

  return objects
    .map(normalizeDSpaceItem)
    .filter((p): p is AcademicPaper => p !== null);
}
