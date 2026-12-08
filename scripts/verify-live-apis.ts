/**
 * Live integration verification script for Axiom Scholar.
 * Queries real official academic APIs via executeAggregatedSearch.
 * Run with: npx tsx scripts/verify-live-apis.ts
 */
import { executeAggregatedSearch } from "../src/lib/search/aggregator";

async function main() {
  console.log("=== Test 1: Multi-source topic search ('CRISPR-Cas9 off-target effects') ===");
  const topicRes = await executeAggregatedSearch({
    query: "CRISPR-Cas9 off-target effects",
    mode: "all",
    page: 1,
    pageSize: 10,
    filters: { sort: "relevance" },
  });

  console.log(`Took: ${topicRes.tookMs}ms | Total deduplicated: ${topicRes.totalResults}`);
  console.log("Source statuses:");
  for (const s of topicRes.sourceStatuses) {
    console.log(`  - ${s.name}: ${s.status} (${s.count} items, ${s.latencyMs}ms)${s.message ? ` [${s.message}]` : ""}`);
  }
  console.log("Top 3 results:");
  for (const r of topicRes.results.slice(0, 3)) {
    console.log(`  * [${r.peerReviewStatus}] (${r.sources.join("+")}) ${r.title} (${r.year ?? "n/a"}) -> ${r.url}`);
  }

  console.log("\n=== Test 2: Exact DOI Lookup ('10.1038/s41586-020-2649-2') ===");
  const doiRes = await executeAggregatedSearch({
    query: "10.1038/s41586-020-2649-2",
    mode: "all",
    page: 1,
    pageSize: 5,
    filters: {},
  });
  console.log(`Effective mode: ${doiRes.effectiveMode} | Results: ${doiRes.results.length}`);
  if (doiRes.results[0]) {
    const p = doiRes.results[0];
    console.log(`  Title: ${p.title}`);
    console.log(`  Sources merged: ${p.sources.join(", ")}`);
    console.log(`  Peer review: ${p.peerReviewStatus} (${p.peerReviewNote})`);
    console.log(`  URL: ${p.url}`);
  }

  console.log("\n=== Test 3: Filtered search (arXiv + OpenAlex, since 2023) ===");
  const filteredRes = await executeAggregatedSearch({
    query: "quantum error correction",
    mode: "all",
    page: 1,
    pageSize: 5,
    filters: {
      yearFrom: 2023,
      sources: ["arxiv", "openalex"],
      sort: "date_desc",
    },
  });
  console.log(`Filtered results: ${filteredRes.results.length}`);
  for (const r of filteredRes.results.slice(0, 3)) {
    console.log(`  * ${r.year} | ${r.publicationType} | ${r.peerReviewStatus} | ${r.title}`);
  }
}

main().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
