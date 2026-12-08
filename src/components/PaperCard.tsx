"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileText,
  FlaskConical,
  Info,
  Lock,
  Quote,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import { ACADEMIC_SOURCES } from "@/lib/sources/metadata";
import type { AcademicPaper, PublicationType } from "@/types/academic";

const TYPE_LABELS: Record<PublicationType, string> = {
  "journal-article": "Journal Article",
  preprint: "Preprint",
  "conference-paper": "Conference Paper",
  review: "Review Article",
  "book-chapter": "Book / Chapter",
  thesis: "Thesis / Dissertation",
  report: "Scientific Report",
  other: "Scholarly Work",
};

interface PaperCardProps {
  paper: AcademicPaper;
  index: number;
}

export function PaperCard({ paper, index }: PaperCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copiedDoi, setCopiedDoi] = useState(false);

  const visibleAuthors = paper.authors.slice(0, 5);
  const remainingAuthors = Math.max(0, paper.authors.length - 5);
  const primaryAffiliation = paper.authors.find((a) => a.affiliation)?.affiliation;

  const abstractText = paper.abstract;
  const isLongAbstract = Boolean(abstractText && abstractText.length > 320);
  const displayedAbstract =
    abstractText && !expanded && isLongAbstract
      ? `${abstractText.slice(0, 320).trimEnd()}...`
      : abstractText;

  const handleCopyDoi = async () => {
    if (!paper.doi) return;
    try {
      await navigator.clipboard.writeText(paper.doi);
      setCopiedDoi(true);
      setTimeout(() => setCopiedDoi(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.24) }}
      className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card transition-all duration-200 hover:border-accent-500/40 hover:shadow-card-hover sm:p-6"
    >
      {/* Top Status & Source Attribution Row */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {/* Publication Type */}
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
          <BookOpen className="h-3 w-3 text-slate-500" />
          {TYPE_LABELS[paper.publicationType]}
        </span>

        {/* Peer Review Badge — strictly verified vs preprint vs unverified */}
        {paper.peerReviewStatus === "verified_peer_reviewed" && (
          <span
            title={paper.peerReviewNote}
            className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Verified Peer-Reviewed
          </span>
        )}
        {paper.peerReviewStatus === "preprint" && (
          <span
            title={paper.peerReviewNote}
            className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800"
          >
            <FlaskConical className="h-3.5 w-3.5 text-amber-600" />
            Preprint · Not Peer-Reviewed
          </span>
        )}
        {paper.peerReviewStatus === "unverified" && (
          <span
            title={paper.peerReviewNote}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600"
          >
            <Info className="h-3.5 w-3.5 text-slate-400" />
            Peer Review Unverified
          </span>
        )}

        {/* Open Access Status */}
        {paper.openAccessStatus === "open_access" ? (
          <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800">
            <Unlock className="h-3 w-3 text-sky-600" />
            Open Access
          </span>
        ) : (
          <span
            title="Full-text open access could not be verified; link directs to official publisher/DOI record."
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-500"
          >
            <Lock className="h-3 w-3 text-slate-400" />
            Publisher / Abstract Record
          </span>
        )}

        {/* Source Database Attribution Pills */}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {paper.sources.map((srcId) => (
            <span
              key={srcId}
              className="rounded-md bg-navy-900/5 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-navy-800"
            >
              {ACADEMIC_SOURCES[srcId]?.shortName ?? srcId}
            </span>
          ))}
        </div>
      </div>

      {/* Title */}
      <h2 className="font-serif text-lg font-semibold leading-snug text-navy-900 sm:text-xl">
        <a
          href={paper.url}
          target="_blank"
          rel="noopener noreferrer"
          className="transition-colors hover:text-accent-600"
        >
          {paper.title}
        </a>
      </h2>

      {/* Authors, Year & Venue */}
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
        {visibleAuthors.length > 0 ? (
          <span className="font-medium text-slate-800">
            {visibleAuthors.map((a) => a.name).join(", ")}
            {remainingAuthors > 0 ? ` +${remainingAuthors} more` : ""}
          </span>
        ) : (
          <span className="italic text-slate-400">Authors not listed</span>
        )}

        {paper.year && (
          <>
            <span className="text-slate-300">·</span>
            <span className="font-mono text-xs font-semibold text-navy-800">
              {paper.year}
            </span>
          </>
        )}

        {paper.venue && (
          <>
            <span className="text-slate-300">·</span>
            <span className="italic text-slate-600">{paper.venue}</span>
          </>
        )}
      </div>

      {primaryAffiliation && (
        <p className="mt-1 text-xs text-slate-500">
          Affiliation: {primaryAffiliation}
        </p>
      )}

      {/* Abstract */}
      <div className="mt-3.5 text-sm leading-relaxed text-slate-600">
        {displayedAbstract ? (
          <>
            <p>{displayedAbstract}</p>
            {isLongAbstract && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="mt-1.5 text-xs font-semibold text-accent-600 hover:text-accent-500"
              >
                {expanded ? "Show less" : "Read full abstract"}
              </button>
            )}
          </>
        ) : (
          <p className="flex items-center gap-1.5 text-xs italic text-slate-400">
            <AlertCircle className="h-3.5 w-3.5" />
            Abstract not provided in the upstream source API response.
          </p>
        )}
      </div>

      {/* Research Fields */}
      {paper.fields.length > 0 && (
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {paper.fields.map((field) => (
            <span
              key={field}
              className="rounded-full bg-ivory-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600"
            >
              {field}
            </span>
          ))}
        </div>
      )}

      {/* Bottom Metadata & Action Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
          {paper.citationCount !== null && (
            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
              <Quote className="h-3.5 w-3.5 text-accent-500" />
              {paper.citationCount.toLocaleString()} citations
            </span>
          )}

          {paper.doi && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-600">
              <span>DOI:</span>
              <a
                href={`https://doi.org/${paper.doi}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-slate-300 underline-offset-2 hover:text-accent-600"
              >
                {paper.doi}
              </a>
              <button
                type="button"
                onClick={handleCopyDoi}
                title="Copy DOI"
                aria-label="Copy DOI to clipboard"
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900"
              >
                {copiedDoi ? (
                  <Check className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
            </span>
          )}

          {paper.pmid && (
            <span className="font-mono text-[11px] text-slate-500">
              PMID: {paper.pmid}
            </span>
          )}

          {paper.arxivId && (
            <span className="font-mono text-[11px] text-slate-500">
              arXiv: {paper.arxivId}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {paper.pdfUrl && (
            <a
              href={paper.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-100"
            >
              <FileText className="h-3.5 w-3.5" />
              Open PDF
            </a>
          )}

          <a
            href={paper.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-600"
          >
            <span>Read Paper</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </motion.article>
  );
}
