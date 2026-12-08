import type {
  AcademicPaper,
  PublicationType,
  SearchFacets,
  SearchFilters,
  SearchMode,
  SortOption,
  SourceId,
} from "@/types/academic";

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "of",
  "in",
  "on",
  "for",
  "to",
  "and",
  "or",
  "with",
  "by",
  "from",
  "is",
  "are",
  "what",
  "how",
  "why",
  "when",
  "which",
  "does",
  "do",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

export function scorePapers(
  papers: AcademicPaper[],
  query: string,
  mode: SearchMode
): AcademicPaper[] {
  const phrase = query.toLowerCase().trim();
  const tokens = tokenize(query);

  return papers.map((paper) => {
    const titleLower = paper.title.toLowerCase();
    const abstractLower = (paper.abstract || "").toLowerCase();
    const authorsLower = paper.authors.map((a) => a.name.toLowerCase()).join(" ");
    const affLower = paper.authors
      .map((a) => (a.affiliation || "").toLowerCase())
      .join(" ");
    const fieldsLower = paper.fields.join(" ").toLowerCase();
    const venueLower = (paper.venue || "").toLowerCase();

    let score = 0;

    if (mode === "doi" && paper.doi && phrase.includes(paper.doi)) {
      score += 120;
    }

    // Exact phrase match
    if (phrase.length >= 3) {
      if (titleLower.includes(phrase)) score += 42;
      if (abstractLower.includes(phrase)) score += 18;
      if (mode === "author" && authorsLower.includes(phrase)) score += 60;
      if (mode === "institution" && affLower.includes(phrase)) score += 55;
    }

    // Token coverage
    if (tokens.length > 0) {
      let titleHits = 0;
      let abstractHits = 0;
      let authorHits = 0;

      for (const t of tokens) {
        if (titleLower.includes(t)) titleHits++;
        if (abstractLower.includes(t)) abstractHits++;
        if (authorsLower.includes(t)) authorHits++;
        if (fieldsLower.includes(t) || venueLower.includes(t)) score += 3;
      }

      const titleRatio = titleHits / tokens.length;
      const abstractRatio = abstractHits / tokens.length;
      score += titleRatio * 38;
      score += abstractRatio * 16;

      if (mode === "author") {
        score += (authorHits / tokens.length) * 45;
      }
      if (mode === "title") {
        score += titleRatio * 35;
      }
    }

    // Cross-database corroboration bonus
    score += Math.min(24, (paper.sources.length - 1) * 10);

    // Quality & metadata signals (modest weight so recent uncited papers still appear)
    if (paper.citationCount && paper.citationCount > 0) {
      score += Math.min(16, Math.log10(1 + paper.citationCount) * 4.2);
    }
    if (paper.abstract) score += 5;
    if (paper.doi) score += 4;
    if (paper.peerReviewStatus === "verified_peer_reviewed") score += 4;

    return {
      ...paper,
      relevanceScore: Math.round(score * 10) / 10,
    };
  });
}

export function applyFilters(
  papers: AcademicPaper[],
  filters: SearchFilters
): AcademicPaper[] {
  return papers.filter((paper) => {
    if (filters.yearFrom !== undefined) {
      if (paper.year === null || paper.year < filters.yearFrom) return false;
    }
    if (filters.yearTo !== undefined) {
      if (paper.year === null || paper.year > filters.yearTo) return false;
    }
    if (
      filters.publicationType &&
      filters.publicationType !== "all" &&
      paper.publicationType !== filters.publicationType
    ) {
      return false;
    }
    if (filters.sources && filters.sources.length > 0) {
      const hasMatchingSource = paper.sources.some((s) =>
        filters.sources!.includes(s)
      );
      if (!hasMatchingSource) return false;
    }
    if (filters.openAccessOnly && paper.openAccessStatus !== "open_access") {
      return false;
    }
    if (
      filters.peerReviewedOnly &&
      paper.peerReviewStatus !== "verified_peer_reviewed"
    ) {
      return false;
    }
    if (filters.field) {
      const needle = filters.field.toLowerCase();
      const haystack = [
        ...paper.fields,
        paper.venue || "",
        paper.title,
        paper.abstract || "",
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });
}

export function sortPapers(
  papers: AcademicPaper[],
  sort: SortOption = "relevance"
): AcademicPaper[] {
  const copy = [...papers];
  copy.sort((a, b) => {
    if (sort === "date_desc") {
      const ya = a.year ?? 0;
      const yb = b.year ?? 0;
      if (yb !== ya) return yb - ya;
      const da = a.publishedDate || "";
      const db = b.publishedDate || "";
      if (db !== da) return db.localeCompare(da);
      return b.relevanceScore - a.relevanceScore;
    }
    if (sort === "date_asc") {
      const ya = a.year ?? 9999;
      const yb = b.year ?? 9999;
      if (ya !== yb) return ya - yb;
      const da = a.publishedDate || "9999";
      const db = b.publishedDate || "9999";
      if (da !== db) return da.localeCompare(db);
      return b.relevanceScore - a.relevanceScore;
    }
    if (sort === "citations_desc") {
      const ca = a.citationCount ?? -1;
      const cb = b.citationCount ?? -1;
      if (cb !== ca) return cb - ca;
      return b.relevanceScore - a.relevanceScore;
    }
    // Relevance
    if (b.relevanceScore !== a.relevanceScore) {
      return b.relevanceScore - a.relevanceScore;
    }
    return (b.year ?? 0) - (a.year ?? 0);
  });
  return copy;
}

export function computeFacets(papers: AcademicPaper[]): SearchFacets {
  const yearMap = new Map<number, number>();
  const fieldMap = new Map<string, number>();
  const typeMap = new Map<PublicationType, number>();
  const sourceMap = new Map<SourceId, number>();

  for (const p of papers) {
    if (p.year !== null) {
      yearMap.set(p.year, (yearMap.get(p.year) ?? 0) + 1);
    }
    typeMap.set(p.publicationType, (typeMap.get(p.publicationType) ?? 0) + 1);
    for (const s of p.sources) {
      sourceMap.set(s, (sourceMap.get(s) ?? 0) + 1);
    }
    for (const f of p.fields) {
      const normalized = f.trim();
      if (normalized) {
        fieldMap.set(normalized, (fieldMap.get(normalized) ?? 0) + 1);
      }
    }
  }

  return {
    years: Array.from(yearMap.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => b.year - a.year)
      .slice(0, 12),
    fields: Array.from(fieldMap.entries())
      .map(([field, count]) => ({ field, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12),
    publicationTypes: Array.from(typeMap.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count),
    sources: Array.from(sourceMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count),
  };
}
