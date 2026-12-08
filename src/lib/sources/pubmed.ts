import { XMLParser } from "fast-xml-parser";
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
} from "@/lib/utils/text";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  isArray: (name) =>
    [
      "PubmedArticle",
      "Author",
      "AbstractText",
      "PublicationType",
      "ArticleId",
      "MeshHeading",
    ].includes(name),
});

function extractText(val: unknown): string {
  if (typeof val === "string") return val;
  if (typeof val === "number") return String(val);
  if (val && typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if (typeof obj["#text"] === "string" || typeof obj["#text"] === "number") {
      return String(obj["#text"]);
    }
    return Object.values(obj).map(extractText).join(" ");
  }
  return "";
}

interface PubmedArticleXml {
  MedlineCitation?: {
    PMID?: unknown;
    Article?: {
      ArticleTitle?: unknown;
      Abstract?: {
        AbstractText?: unknown[];
      };
      AuthorList?: {
        Author?: Array<{
          LastName?: unknown;
          ForeName?: unknown;
          CollectiveName?: unknown;
          AffiliationInfo?: { Affiliation?: unknown } | Array<{ Affiliation?: unknown }>;
        }>;
      };
      Journal?: {
        Title?: unknown;
        ISOAbbreviation?: unknown;
        JournalIssue?: {
          PubDate?: {
            Year?: unknown;
            MedlineDate?: unknown;
          };
        };
      };
      PublicationTypeList?: {
        PublicationType?: unknown[];
      };
    };
    MeshHeadingList?: {
      MeshHeading?: Array<{
        DescriptorName?: unknown;
      }>;
    };
  };
  PubmedData?: {
    ArticleIdList?: {
      ArticleId?: Array<{
        "@_IdType"?: string;
        "#text"?: unknown;
      }>;
    };
  };
}

function normalizePubmedArticle(article: PubmedArticleXml): AcademicPaper | null {
  const medline = article.MedlineCitation;
  const art = medline?.Article;
  if (!art) return null;

  const pmid = extractText(medline?.PMID).trim();
  const title = cleanAcademicText(extractText(art.ArticleTitle));
  if (!pmid || !title) return null;

  const idList = article.PubmedData?.ArticleIdList?.ArticleId ?? [];
  const doiRaw = idList.find((i) => i["@_IdType"] === "doi")?.["#text"];
  const pmcidRaw = idList.find((i) => i["@_IdType"] === "pmc")?.["#text"];
  const doi = normalizeDoi(extractText(doiRaw));
  const pmcid = pmcidRaw ? extractText(pmcidRaw).trim() : null;

  const abstractParts = (art.Abstract?.AbstractText ?? [])
    .map((part) => {
      if (part && typeof part === "object") {
        const obj = part as Record<string, unknown>;
        const label = typeof obj["@_Label"] === "string" ? `${obj["@_Label"]}: ` : "";
        return `${label}${extractText(part)}`;
      }
      return extractText(part);
    })
    .filter(Boolean);
  const abstract = cleanAcademicText(abstractParts.join(" "));

  const pubTypes = (art.PublicationTypeList?.PublicationType ?? []).map((t) =>
    extractText(t).toLowerCase()
  );

  const isPreprint = pubTypes.some((t) => t.includes("preprint"));
  let publicationType: PublicationType = "journal-article";
  let peerReviewStatus: PeerReviewStatus = "verified_peer_reviewed";
  let peerReviewNote = "MEDLINE / PubMed peer-reviewed biomedical journal record.";

  if (isPreprint) {
    publicationType = "preprint";
    peerReviewStatus = "preprint";
    peerReviewNote = "Preprint indexed in PubMed — not peer-reviewed.";
  } else if (pubTypes.some((t) => t.includes("review"))) {
    publicationType = "review";
  } else if (pubTypes.some((t) => t.includes("congress"))) {
    publicationType = "conference-paper";
  }

  const authors = (art.AuthorList?.Author ?? [])
    .slice(0, 12)
    .map((a) => {
      const collective = cleanAcademicText(extractText(a.CollectiveName));
      const fullName =
        collective ||
        cleanAcademicText(
          `${extractText(a.ForeName)} ${extractText(a.LastName)}`.trim()
        );
      const affObj = Array.isArray(a.AffiliationInfo)
        ? a.AffiliationInfo[0]
        : a.AffiliationInfo;
      return {
        name: fullName || "",
        affiliation: cleanAcademicText(extractText(affObj?.Affiliation)) || undefined,
      };
    })
    .filter((a) => a.name.length > 0);

  const pubDate = art.Journal?.JournalIssue?.PubDate;
  const year =
    parseValidYear(extractText(pubDate?.Year)) ??
    parseValidYear(extractText(pubDate?.MedlineDate));

  const venue =
    cleanAcademicText(extractText(art.Journal?.Title)) ||
    cleanAcademicText(extractText(art.Journal?.ISOAbbreviation));

  const fields = (medline?.MeshHeadingList?.MeshHeading ?? [])
    .map((m) => cleanAcademicText(extractText(m.DescriptorName)))
    .filter((m): m is string => Boolean(m))
    .slice(0, 5);

  const pubmedUrl = `https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(pmid)}/`;

  return {
    id: doi ? `doi:${doi}` : `pmid:${pmid}`,
    title: title.replace(/\.$/, ""),
    authors,
    year,
    publishedDate: year ? String(year) : null,
    venue,
    abstract,
    doi,
    pmid,
    pmcid,
    arxivId: null,
    url: doi ? `https://doi.org/${doi}` : pubmedUrl,
    pdfUrl: pmcid
      ? `https://pmc.ncbi.nlm.nih.gov/articles/${encodeURIComponent(pmcid)}/pdf/`
      : null,
    source: "pubmed",
    sources: ["pubmed"],
    sourceRecords: [
      {
        source: "pubmed",
        url: pubmedUrl,
        nativeId: pmid,
      },
    ],
    publicationType,
    peerReviewStatus,
    peerReviewNote,
    openAccessStatus: pmcid ? "open_access" : "closed_or_unknown",
    citationCount: null,
    fields,
    relevanceScore: 0,
  };
}

export async function searchPubMed(
  input: SearchQueryInput,
  detectedDoi: string | null
): Promise<AcademicPaper[]> {
  const apiKey = process.env.NCBI_API_KEY?.trim();
  const cleanQ = input.query.replace(/["\[\]]/g, " ").trim();

  let term = cleanQ;
  if (input.mode === "doi" || detectedDoi) {
    const doi = detectedDoi || normalizeDoi(input.query);
    if (!doi) return [];
    term = `${doi}[DOI]`;
  } else if (input.mode === "title") {
    term = `${cleanQ}[Title]`;
  } else if (input.mode === "author") {
    term = `${cleanQ}[Author]`;
  } else if (input.mode === "institution") {
    term = `${cleanQ}[Affiliation]`;
  }

  const { yearFrom, yearTo, openAccessOnly, sort } = input.filters;
  if (yearFrom || yearTo) {
    const from = yearFrom || 1800;
    const to = yearTo || new Date().getFullYear() + 1;
    term += ` AND (${from}:${to}[dp])`;
  }
  if (openAccessOnly) {
    term += " AND free full text[sb]";
  }

  const limit = Math.min(15, input.pageSize);
  const retstart = (input.page - 1) * limit;

  const esearchParams = new URLSearchParams({
    db: "pubmed",
    term,
    retmode: "json",
    retmax: String(limit),
    retstart: String(retstart),
    sort: sort === "date_desc" ? "pub_date" : "relevance",
  });
  if (apiKey) esearchParams.set("api_key", apiKey);

  const esearchRes = await fetchWithTimeout(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?${esearchParams.toString()}`
  );
  const esearchJson = (await esearchRes.json()) as {
    esearchresult?: { idlist?: string[] };
  };

  const ids = esearchJson.esearchresult?.idlist ?? [];
  if (ids.length === 0) return [];

  const efetchParams = new URLSearchParams({
    db: "pubmed",
    id: ids.join(","),
    retmode: "xml",
  });
  if (apiKey) efetchParams.set("api_key", apiKey);

  const efetchRes = await fetchWithTimeout(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?${efetchParams.toString()}`
  );
  const xmlText = await efetchRes.text();
  const parsed = xmlParser.parse(xmlText) as {
    PubmedArticleSet?: { PubmedArticle?: PubmedArticleXml[] };
  };

  return (parsed.PubmedArticleSet?.PubmedArticle ?? [])
    .map(normalizePubmedArticle)
    .filter((p): p is AcademicPaper => p !== null);
}
