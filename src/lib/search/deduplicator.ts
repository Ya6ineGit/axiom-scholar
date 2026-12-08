import type { AcademicPaper } from "@/types/academic";
import { normalizeTitleKey } from "@/lib/utils/text";

function getAuthorLastName(paper: AcademicPaper): string | null {
  const first = paper.authors[0]?.name;
  if (!first) return null;
  const parts = first.trim().split(/\s+/);
  return parts[parts.length - 1]?.toLowerCase() || null;
}

function mergePapers(existing: AcademicPaper, incoming: AcademicPaper): AcademicPaper {
  const mergedSources = Array.from(
    new Set([...existing.sources, ...incoming.sources])
  );

  const seenRecordKeys = new Set(
    existing.sourceRecords.map((r) => `${r.source}:${r.nativeId}`)
  );
  const mergedRecords = [...existing.sourceRecords];
  for (const rec of incoming.sourceRecords) {
    const key = `${rec.source}:${rec.nativeId}`;
    if (!seenRecordKeys.has(key)) {
      seenRecordKeys.add(key);
      mergedRecords.push(rec);
    }
  }

  const bestAbstract =
    (incoming.abstract?.length ?? 0) > (existing.abstract?.length ?? 0)
      ? incoming.abstract
      : existing.abstract;

  const bestCitationCount =
    existing.citationCount !== null && incoming.citationCount !== null
      ? Math.max(existing.citationCount, incoming.citationCount)
      : existing.citationCount ?? incoming.citationCount;

  const bestAuthors =
    incoming.authors.length > existing.authors.length ||
    (incoming.authors.some((a) => a.affiliation) &&
      !existing.authors.some((a) => a.affiliation))
      ? incoming.authors
      : existing.authors;

  let peerReviewStatus = existing.peerReviewStatus;
  let peerReviewNote = existing.peerReviewNote;
  let publicationType = existing.publicationType;

  if (
    existing.peerReviewStatus === "verified_peer_reviewed" ||
    incoming.peerReviewStatus === "verified_peer_reviewed"
  ) {
    peerReviewStatus = "verified_peer_reviewed";
    peerReviewNote =
      existing.peerReviewStatus === "verified_peer_reviewed"
        ? existing.peerReviewNote
        : incoming.peerReviewNote;
    if (publicationType === "preprint" && incoming.publicationType !== "preprint") {
      publicationType = incoming.publicationType;
    }
  } else if (
    existing.peerReviewStatus === "preprint" ||
    incoming.peerReviewStatus === "preprint"
  ) {
    // If one is a non-preprint journal article and the other is a preprint, prefer journal-article
    if (existing.publicationType !== "preprint") {
      peerReviewStatus = existing.peerReviewStatus;
    } else if (incoming.publicationType !== "preprint") {
      peerReviewStatus = incoming.peerReviewStatus;
      peerReviewNote = incoming.peerReviewNote;
      publicationType = incoming.publicationType;
    }
  }

  const openAccessStatus =
    existing.openAccessStatus === "open_access" ||
    incoming.openAccessStatus === "open_access"
      ? "open_access"
      : "closed_or_unknown";

  const doi = existing.doi || incoming.doi;
  const pmid = existing.pmid || incoming.pmid;
  const pmcid = existing.pmcid || incoming.pmcid;
  const arxivId = existing.arxivId || incoming.arxivId;

  const url = doi
    ? `https://doi.org/${doi}`
    : existing.url || incoming.url;

  return {
    ...existing,
    doi,
    pmid,
    pmcid,
    arxivId,
    url,
    pdfUrl: existing.pdfUrl || incoming.pdfUrl,
    venue:
      existing.venue && !existing.venue.toLowerCase().includes("preprint repository")
        ? existing.venue
        : incoming.venue || existing.venue,
    year: existing.year ?? incoming.year,
    publishedDate: existing.publishedDate || incoming.publishedDate,
    abstract: bestAbstract,
    authors: bestAuthors,
    citationCount: bestCitationCount,
    openAccessStatus,
    peerReviewStatus,
    peerReviewNote,
    publicationType,
    sources: mergedSources,
    sourceRecords: mergedRecords,
    fields: Array.from(new Set([...existing.fields, ...incoming.fields])).slice(
      0,
      6
    ),
  };
}

/**
 * Deduplicates academic publications using DOI, PMID, arXiv ID, and normalized title + year/author matching.
 */
export function deduplicatePapers(papers: AcademicPaper[]): AcademicPaper[] {
  const canonical: AcademicPaper[] = [];
  const doiIndex = new Map<string, number>();
  const pmidIndex = new Map<string, number>();
  const arxivIndex = new Map<string, number>();
  const titleIndex = new Map<string, number[]>();

  for (const paper of papers) {
    let matchIdx: number | undefined;

    if (paper.doi) {
      matchIdx = doiIndex.get(paper.doi);
    }
    if (matchIdx === undefined && paper.pmid) {
      matchIdx = pmidIndex.get(paper.pmid);
    }
    if (matchIdx === undefined && paper.arxivId) {
      matchIdx = arxivIndex.get(paper.arxivId);
    }

    const titleKey = normalizeTitleKey(paper.title);
    if (matchIdx === undefined && titleKey.length >= 12) {
      const candidates = titleIndex.get(titleKey) ?? [];
      const incomingAuthor = getAuthorLastName(paper);
      for (const idx of candidates) {
        const existing = canonical[idx];
        const yearDiff =
          existing.year !== null && paper.year !== null
            ? Math.abs(existing.year - paper.year)
            : 0;
        const existingAuthor = getAuthorLastName(existing);
        const authorMatches =
          !incomingAuthor ||
          !existingAuthor ||
          incomingAuthor === existingAuthor;

        if (yearDiff <= 1 && authorMatches) {
          matchIdx = idx;
          break;
        }
      }
    }

    if (matchIdx !== undefined) {
      const merged = mergePapers(canonical[matchIdx], paper);
      canonical[matchIdx] = merged;
      if (merged.doi) doiIndex.set(merged.doi, matchIdx);
      if (merged.pmid) pmidIndex.set(merged.pmid, matchIdx);
      if (merged.arxivId) arxivIndex.set(merged.arxivId, matchIdx);
    } else {
      const newIdx = canonical.length;
      canonical.push(paper);
      if (paper.doi) doiIndex.set(paper.doi, newIdx);
      if (paper.pmid) pmidIndex.set(paper.pmid, newIdx);
      if (paper.arxivId) arxivIndex.set(paper.arxivId, newIdx);
      if (titleKey.length >= 12) {
        const arr = titleIndex.get(titleKey) ?? [];
        arr.push(newIdx);
        titleIndex.set(titleKey, arr);
      }
    }
  }

  return canonical;
}
