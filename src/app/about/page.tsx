import type { Metadata } from "next";
import Link from "next/link";
import { Cpu, Globe, Layers, Lock, Server, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "About the Project",
  description:
    "Architecture, design principles, and self-hosting details behind the Axiom Scholar academic search engine.",
};

export default function AboutPage() {
  return (
    <div className="bg-ivory-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-10">
        <header className="border-b border-slate-200 pb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent-600">
            Academic Class Project
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-navy-900 sm:text-4xl">
            About Axiom Scholar
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Axiom Scholar is a full-stack scientific and academic search engine
            developed to demonstrate reliable information retrieval, API
            orchestration, source verification, web security, and self-hosted
            production deployment.
          </p>
        </header>

        <section className="grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Layers className="h-5 w-5 text-accent-600" />
            <h2 className="mt-3 text-lg font-semibold text-navy-900">
              Full-Stack Architecture
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Built with Next.js App Router, React, TypeScript, and Tailwind CSS
              on the frontend, paired with server-side Node.js API routes that
              query official scholarly APIs concurrently, normalize heterogeneous
              JSON and XML schemas, and return unified results.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <ShieldCheck className="h-5 w-5 text-accent-600" />
            <h2 className="mt-3 text-lg font-semibold text-navy-900">
              Research Integrity First
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Every card displays real metadata retrieved live from recognized
              institutions and registries. Abstracts, citation counts, DOIs, and
              open-access links are never fabricated or guessed when omitted by
              an upstream API.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Lock className="h-5 w-5 text-accent-600" />
            <h2 className="mt-3 text-lg font-semibold text-navy-900">
              Security &amp; Abuse Protection
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              API credentials remain strictly server-side in environment
              variables. All inputs are validated with Zod schemas, upstream
              XML/HTML fragments are stripped before rendering, rate limits
              protect backend endpoints, and strict HTTP security headers are
              enforced.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Server className="h-5 w-5 text-accent-600" />
            <h2 className="mt-3 text-lg font-semibold text-navy-900">
              Self-Hosted Public Deployment
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Configured to run locally on a personal computer and expose HTTPS
              access worldwide via Cloudflare Tunnel without requiring router
              port forwarding or exposing internal development ports.
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-navy-800 bg-navy-900 p-7 text-slate-200">
          <div className="flex items-center gap-2 text-accent-400">
            <Cpu className="h-5 w-5" />
            <h2 className="font-serif text-xl font-bold text-white">
              Technology Stack Summary
            </h2>
          </div>
          <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            <li>· Framework: Next.js 15 (App Router) &amp; React 19</li>
            <li>· Language: TypeScript (strict mode)</li>
            <li>· Styling: Tailwind CSS, Lucide Icons &amp; Framer Motion</li>
            <li>· Validation &amp; Parsing: Zod &amp; fast-xml-parser</li>
            <li>· Performance: Parallel fetches &amp; LRU TTL result caching</li>
            <li>· Public Hosting: Production Node.js + Cloudflare Tunnel</li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/sources"
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent-500 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-400 hover:text-navy-950"
            >
              <Globe className="h-4 w-4" />
              Explore Data Sources
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
            >
              Start Searching
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
