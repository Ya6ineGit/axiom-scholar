import type { Metadata } from "next";
import { Suspense } from "react";
import { ResultSkeleton } from "@/components/ResultSkeleton";
import { SearchResultsClient } from "@/components/SearchResultsClient";

export const metadata: Metadata = {
  title: "Search Results",
  description:
    "Explore verified peer-reviewed journals, university papers, and scientific preprints.",
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl space-y-4 px-4 py-12">
          <ResultSkeleton />
          <ResultSkeleton />
          <ResultSkeleton />
        </div>
      }
    >
      <SearchResultsClient />
    </Suspense>
  );
}
