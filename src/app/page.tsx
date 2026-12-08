import Link from "next/link";
import {
  ArrowUpRight,
  BookMarked,
  Database,
  FileCheck2,
  GitMerge,
  Globe2,
  Microscope,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SearchBar } from "@/components/SearchBar";
import { ACADEMIC_SOURCES, SOURCE_ORDER } from "@/lib/sources/metadata";

const SUGGESTED_TOPICS = [
  {
    label: "CRISPR-Cas9 off-target editing",
    query: "CRISPR-Cas9 off-target effects",
    tag: "Genetics",
  },
  {
    label: "Quantum error correction",
    query: "quantum error correction surface code",
    tag: "Physics",
  },
  {
    label: "Protein structure prediction",
    query: "transformer protein folding structure prediction",
    tag: "AI & Biology",
  },
  {
    label: "Climate tipping points",
    query: "climate tipping points AMOC",
    tag: "Earth Science",
  },
  {
    label: "mRNA lipid nanoparticles",
    query: "mRNA lipid nanoparticles immunogenicity",
    tag: "Immunology",
  },
  {
    label: "Lookup DOI: 10.1038/s41586-020-2649-2",
    query: "10.1038/s41586-020-2649-2",
    tag: "DOI Lookup",
  },
];

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="hero-gradient relative overflow-hidden border-b border-navy-800 px-4 pb-20 pt-16 text-white sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-accent-400/30 bg-navy-800/80 px-3.5 py-1.5 text-xs font-medium text-accent-400 shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              Official Scholarly APIs Only · Peer-Review &amp; Preprint Verified
            </span>
          </div>

          <h1 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
            Scientific Discovery Anchored in{" "}
            <span className="bg-gradient-to-r from-sky-300 to-cyan-200 bg-clip-text text-transparent">
              Verified Literature
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Search peer-reviewed journals, biomedical indices, university
            repositories, and scientific preprints across eight official academic
            databases simultaneously — with transparent source attribution and
            DOI deduplication.
          </p>

          {/* Main Search Bar */}
          <div className="mx-auto mt-9 max-w-3xl text-left">
            <SearchBar variant="hero" />
          </div>

          {/* Suggested Scientific Topics */}
          <div className="mx-auto mt-8 max-w-3xl">
            <div className="mb-3 flex items-center justify-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-accent-400" />
              <span>Explore Scientific Topics</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {SUGGESTED_TOPICS.map((topic) => (
                <Link
                  key={topic.query}
                  href={`/search?q=${encodeURIComponent(topic.query)}&mode=${
                    topic.tag === "DOI Lookup" ? "doi" : "all"
                  }`}
                  className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-navy-800/70 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-all hover:border-accent-400/50 hover:bg-navy-800 hover:text-white"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-accent-400">
                    {topic.tag}
                  </span>
                  <span>{topic.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Credibility Pillars */}
      <section className="border-b border-slate-200 bg-white px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-ivory-50 p-6">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-accent-400">
                <GitMerge className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-navy-900">
                Cross-Database Deduplication
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Parallel queries across eight scholarly APIs are merged using
                normalized DOIs, PMIDs, arXiv IDs, and title-author fingerprints
                to eliminate duplicates and enrich abstracts.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-ivory-50 p-6">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-accent-400">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-navy-900">
                Strict Peer-Review Distinction
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Preprints from arXiv or Europe PMC PPR are explicitly labeled as
                non-peer-reviewed. Journal records are marked verified only when
                backed by vetted indices like MEDLINE or DOAJ.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-ivory-50 p-6">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-accent-400">
                <Globe2 className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-navy-900">
                No Scraping, Zero Fabrication
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Every result originates directly from official academic APIs
                queried server-side. Consumer blogs, forums, and unverified
                websites are excluded by architecture.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Academic Databases Section */}
      <section className="academic-grid-bg px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent-600">
                <Database className="h-3.5 w-3.5" />
                <span>Integrated Scholarly Infrastructure</span>
              </div>
              <h2 className="mt-2 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
                Official Academic Databases Queried
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">
                Axiom Scholar aggregates real-time bibliographic metadata,
                citations, and open-access links from eight recognized scientific
                and university repositories.
              </p>
            </div>

            <Link
              href="/sources"
              className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-navy-900 shadow-sm transition-colors hover:border-accent-500 hover:text-accent-600"
            >
              <BookMarked className="h-4 w-4" />
              <span>View Full Methodology</span>
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SOURCE_ORDER.map((id) => {
              const src = ACADEMIC_SOURCES[id];
              return (
                <div
                  key={id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-accent-500/40 hover:shadow-card"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900/5 text-navy-800">
                        <Microscope className="h-4 w-4 text-accent-600" />
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          src.requiresKey
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        {src.requiresKey ? "API Key Optional" : "Open API"}
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-semibold text-navy-900">
                      {src.name}
                    </h3>
                    <p className="text-xs font-medium text-accent-600">
                      {src.organization}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {src.description}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="font-mono text-[11px] text-slate-500">
                      {src.coverage}
                    </p>
                    <a
                      href={src.homepageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-navy-900 hover:text-accent-600"
                    >
                      <span>Official Registry</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
