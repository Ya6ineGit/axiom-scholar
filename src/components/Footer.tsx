import Link from "next/link";
import { Atom, ExternalLink, ShieldCheck } from "lucide-react";
import { ACADEMIC_SOURCES, SOURCE_ORDER } from "@/lib/sources/metadata";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5 text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-800 text-accent-400">
                <Atom className="h-4 w-4" />
              </span>
              <span className="text-base font-semibold tracking-tight">
                Axiom Scholar
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              An academic literature search platform built for transparent,
              source-attributed scientific discovery. All results are fetched in
              real time from official scholarly APIs and repositories.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-navy-700 bg-navy-900/70 px-3 py-1 text-xs text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-accent-400" />
              <span>Zero web scraping · Zero fabricated metadata</span>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Academic Search
                </Link>
              </li>
              <li>
                <Link
                  href="/sources"
                  className="hover:text-white transition-colors"
                >
                  Sources &amp; Methodology
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="hover:text-white transition-colors"
                >
                  About the Project
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="hover:text-white transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Official Data Sources
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              {SOURCE_ORDER.map((id) => {
                const src = ACADEMIC_SOURCES[id];
                return (
                  <a
                    key={id}
                    href={src.homepageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slate-400 hover:text-accent-400 transition-colors"
                  >
                    <span>{src.name}</span>
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-navy-800 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            Academic Class Project · Metadata attributed to respective scholarly
            APIs and publishers.
          </p>
          <p>Built with Next.js, TypeScript &amp; Official Scholarly APIs</p>
        </div>
      </div>
    </footer>
  );
}
