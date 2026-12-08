import type { Metadata } from "next";
import {
  AlertCircle,
  ExternalLink,
  FlaskConical,
  GitMerge,
  Info,
  ShieldCheck,
} from "lucide-react";
import { ACADEMIC_SOURCES, SOURCE_ORDER } from "@/lib/sources/metadata";

export const metadata: Metadata = {
  title: "Sources & Methodology",
  description:
    "How Axiom Scholar retrieves, verifies, deduplicates, and ranks academic literature exclusively from official scholarly APIs.",
};

export default function SourcesPage() {
  return (
    <div className="bg-ivory-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-12">
        <header className="border-b border-slate-200 pb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent-600">
            Academic Credibility &amp; Provenance
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-navy-900 sm:text-4xl">
            Sources &amp; Methodology
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600">
            Axiom Scholar is designed around one non-negotiable rule: every
            displayed publication must originate from an official scholarly API
            or vetted academic repository. We never scrape general web search
            engines, blogs, forums, or unverified websites, and we never
            fabricate bibliographic metadata.
          </p>
        </header>

        {/* Peer-Review Classification Methodology */}
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-bold text-navy-900">
            Peer-Review &amp; Open-Access Verification Policy
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Many academic aggregators conflate preprints, unvetted conference
            deposits, and peer-reviewed articles. Axiom Scholar refuses to
            automatically mark every record as peer-reviewed. Instead, each
            result receives one of three explicit status labels:
          </p>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-white p-5">
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Verified Peer-Reviewed
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Assigned only when confirmed by a vetted scholarly index:
                DOAJ-vetted open-access journals, PubMed MEDLINE-indexed journal
                articles, or Europe PMC MED/PMC peer-reviewed records.
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-white p-5">
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800">
                <FlaskConical className="h-4 w-4 text-amber-600" />
                Preprint · Not Peer-Reviewed
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Assigned to arXiv e-prints, Europe PMC preprints (PPR), Crossref
                posted-content preprints, and bioRxiv/medRxiv/chemRxiv
                deposits unless matched with a verified peer-reviewed journal
                version.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                <Info className="h-4 w-4 text-slate-500" />
                Peer Review Unverified
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Assigned when general metadata APIs (e.g., Crossref, OpenAlex,
                Semantic Scholar, CORE) list a publication without an
                independent peer-review attestation.
              </p>
            </div>
          </div>
        </section>

        {/* Deduplication & Ranking */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-navy-900">
            <GitMerge className="h-5 w-5 text-accent-600" />
            <h2 className="font-serif text-xl font-bold">
              Multi-Source Aggregation, Deduplication &amp; Ranking
            </h2>
          </div>
          <div className="mt-4 grid gap-6 text-sm leading-relaxed text-slate-600 md:grid-cols-2">
            <div>
              <h3 className="font-semibold text-navy-900">
                Identifier &amp; Fingerprint Deduplication
              </h3>
              <p className="mt-1">
                When querying multiple databases simultaneously, the same study
                often appears in OpenAlex, Crossref, PubMed, and Europe PMC. Our
                deduplication engine merges matching records by normalized DOI,
                PMID, arXiv ID, and normalized title + author surname +
                publication year, preserving the richest abstract, highest
                citation count, and verified open-access PDF links.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-navy-900">
                Relevance Scoring &amp; Graceful Degradation
              </h3>
              <p className="mt-1">
                Results are ranked by title and abstract term coverage, exact
                phrase matching, cross-database corroboration, and logarithmic
                citation signals—or sorted strictly by publication date or
                citation count. Each upstream API runs with strict server-side
                timeouts so an outage or rate limit in one source never blocks
                the remaining databases.
              </p>
            </div>
          </div>
        </section>

        {/* Official Databases Catalog */}
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-bold text-navy-900">
            Configured Official Academic APIs
          </h2>
          <div className="space-y-4">
            {SOURCE_ORDER.map((id) => {
              const src = ACADEMIC_SOURCES[id];
              return (
                <div
                  key={id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-navy-900">
                        {src.name}{" "}
                        <span className="text-sm font-normal text-slate-500">
                          · {src.organization}
                        </span>
                      </h3>
                      <p className="mt-0.5 font-mono text-xs text-accent-600">
                        {src.coverage}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={src.homepageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-navy-900 hover:border-accent-500 hover:text-accent-600"
                      >
                        Homepage
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <a
                        href={src.apiDocsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-600"
                      >
                        API Docs
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-slate-600">
                    {src.description}
                  </p>
                  <p className="mt-2 rounded-lg bg-ivory-50 px-3 py-2 text-xs text-slate-600">
                    <span className="font-semibold text-navy-900">
                      Peer-Review Handling:
                    </span>{" "}
                    {src.peerReviewPolicy}
                  </p>

                  {src.keyEnvVar && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                      <AlertCircle className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        Server env variable:{" "}
                        <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-navy-900">
                          {src.keyEnvVar}
                        </code>{" "}
                        ({src.requiresKey ? "required to enable this source" : "optional for higher rate limits"}).
                      </span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
