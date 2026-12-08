import type { Metadata } from "next";
import { Shield } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Axiom Scholar handles search queries, server-side caching, and rate-limiting without invasive tracking.",
};

export default function PrivacyPage() {
  return (
    <div className="bg-ivory-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-600">
          <Shield className="h-4 w-4" />
          <span>Data Protection &amp; Transparency</span>
        </div>
        <h1 className="mt-2 font-serif text-3xl font-bold text-navy-900">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          Last updated: December 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-600">
          <section>
            <h2 className="text-base font-semibold text-navy-900">
              1. Minimal Data Handling
            </h2>
            <p className="mt-1.5">
              Axiom Scholar does not require user accounts, does not run
              advertising trackers, and does not sell or share personal browsing
              profiles.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-navy-900">
              2. Server-Side Academic API Proxying
            </h2>
            <p className="mt-1.5">
              Your browser sends search queries only to the Axiom Scholar
              backend. The backend forwards the search terms (never your IP
              address or browser cookies) to official scholarly APIs such as
              OpenAlex, Crossref, Europe PMC, PubMed, arXiv, DOAJ, Semantic
              Scholar, and CORE.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-navy-900">
              3. Temporary Caching &amp; Rate Limiting
            </h2>
            <p className="mt-1.5">
              To respect upstream academic API rate limits and improve response
              times, normalized search responses are temporarily stored in an
              in-memory server cache (default 15 minutes) without any user
              identifiers attached. Client IP addresses are processed solely in
              memory for short-window abuse prevention (60-second sliding rate
              limiter) and are not written to persistent analytics databases.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-navy-900">
              4. External Links
            </h2>
            <p className="mt-1.5">
              Clicking &ldquo;Read Paper&rdquo; or &ldquo;Open PDF&rdquo;
              directs you to external scholarly publishers, DOI resolvers
              (doi.org), or university repositories. Those external sites
              operate under their own privacy policies.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
