import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  cleanAcademicText,
  extractDoiFromQuery,
  normalizeDoi,
  reconstructInvertedIndex,
  sanitizeExternalUrl,
} from "../src/lib/utils/text";
import { deduplicatePapers } from "../src/lib/search/deduplicator";
import { applyFilters, scorePapers, sortPapers } from "../src/lib/search/ranker";
import { parseSearchQueryFromUrl } from "../src/lib/security/validation";
import type { AcademicPaper } from "../src/types/academic";

function makePaper(overrides: Partial<AcademicPaper>): AcademicPaper {
  return {
    id: "test:1",
    title: "Sample Scientific Study",
    authors: [{ name: "Ada Lovelace" }],
    year: 2023,
    publishedDate: "2023-05-01",
    venue: "Journal of Science",
    abstract: "An empirical investigation.",
    doi: null,
    pmid: null,
    pmcid: null,
    arxivId: null,
    url: "https://example.org/paper",
    pdfUrl: null,
    source: "openalex",
    sources: ["openalex"],
    sourceRecords: [{ source: "openalex", url: "https://example.org", nativeId: "1" }],
    publicationType: "journal-article",
    peerReviewStatus: "unverified",
    peerReviewNote: "Test note",
    openAccessStatus: "closed_or_unknown",
    citationCount: 10,
    fields: ["Computer Science"],
    relevanceScore: 0,
    ...overrides,
  };
}

describe("Text & DOI utilities", () => {
  it("normalizes DOIs and strips resolver prefixes", () => {
    assert.equal(
      normalizeDoi("https://doi.org/10.1038/S41586-020-2649-2."),
      "10.1038/s41586-020-2649-2"
    );
    assert.equal(
      extractDoiFromQuery("doi:10.1126/science.abc1234"),
      "10.1126/science.abc1234"
    );
    assert.equal(extractDoiFromQuery("quantum computing"), null);
  });

  it("strips JATS/HTML tags and rejects unsafe URLs", () => {
    assert.equal(
      cleanAcademicText("<jats:p>Hello <b>world</b> &amp; AI</jats:p>"),
      "Hello world & AI"
    );
    assert.equal(sanitizeExternalUrl("javascript:alert(1)"), null);
    assert.equal(
      sanitizeExternalUrl("https://arxiv.org/abs/2301.00001"),
      "https://arxiv.org/abs/2301.00001"
    );
  });

  it("reconstructs OpenAlex inverted index abstracts", () => {
    const abs = reconstructInvertedIndex({
      Quantum: [0],
      error: [1],
      correction: [2],
    });
    assert.equal(abs, "Quantum error correction");
  });
});

describe("Deduplication & Peer-Review Upgrade", () => {
  it("merges duplicate DOIs across sources and upgrades verified peer review", () => {
    const p1 = makePaper({
      id: "doi:10.1000/xyz",
      doi: "10.1000/xyz",
      source: "openalex",
      sources: ["openalex"],
      abstract: "Short abstract.",
      citationCount: 42,
      peerReviewStatus: "unverified",
      openAccessStatus: "closed_or_unknown",
    });
    const p2 = makePaper({
      id: "doi:10.1000/xyz",
      doi: "10.1000/xyz",
      source: "doaj",
      sources: ["doaj"],
      abstract: "Much longer detailed peer-reviewed abstract from DOAJ.",
      citationCount: null,
      peerReviewStatus: "verified_peer_reviewed",
      openAccessStatus: "open_access",
      pdfUrl: "https://example.org/paper.pdf",
    });

    const merged = deduplicatePapers([p1, p2]);
    assert.equal(merged.length, 1);
    assert.deepEqual(merged[0].sources, ["openalex", "doaj"]);
    assert.equal(merged[0].peerReviewStatus, "verified_peer_reviewed");
    assert.equal(merged[0].openAccessStatus, "open_access");
    assert.equal(merged[0].citationCount, 42);
    assert.equal(
      merged[0].abstract,
      "Much longer detailed peer-reviewed abstract from DOAJ."
    );
  });

  it("keeps preprints distinct when not corroborated by a vetted journal", () => {
    const preprint = makePaper({
      arxivId: "2401.12345",
      source: "arxiv",
      sources: ["arxiv"],
      publicationType: "preprint",
      peerReviewStatus: "preprint",
      openAccessStatus: "open_access",
    });
    const res = deduplicatePapers([preprint]);
    assert.equal(res[0].peerReviewStatus, "preprint");
  });
});

describe("Filtering, Ranking & Validation", () => {
  it("filters by year, open access, and peer review status", () => {
    const papers = [
      makePaper({
        id: "1",
        year: 2024,
        peerReviewStatus: "verified_peer_reviewed",
        openAccessStatus: "open_access",
      }),
      makePaper({
        id: "2",
        year: 2015,
        peerReviewStatus: "preprint",
        openAccessStatus: "open_access",
      }),
    ];
    const filtered = applyFilters(papers, {
      yearFrom: 2020,
      peerReviewedOnly: true,
      openAccessOnly: true,
    });
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].id, "1");
  });

  it("scores title matches above non-matching abstracts and sorts citations", () => {
    const papers = [
      makePaper({ id: "a", title: "Unrelated Topic", citationCount: 500 }),
      makePaper({ id: "b", title: "CRISPR Gene Editing Review", citationCount: 20 }),
    ];
    const scored = scorePapers(papers, "CRISPR gene editing", "all");
    const byRel = sortPapers(scored, "relevance");
    assert.equal(byRel[0].id, "b");
    const byCit = sortPapers(scored, "citations_desc");
    assert.equal(byCit[0].id, "a");
  });

  it("validates URL search parameters strictly", () => {
    const bad = parseSearchQueryFromUrl(
      new URLSearchParams({ q: "ai", yearFrom: "2024", yearTo: "2020" })
    );
    assert.equal(bad.success, false);

    const ok = parseSearchQueryFromUrl(
      new URLSearchParams({ q: "quantum mechanics", mode: "title", oa: "true" })
    );
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.equal(ok.data.mode, "title");
      assert.equal(ok.data.filters.openAccessOnly, true);
    }
  });
});
