import { z } from "zod";
import type {
  PublicationType,
  SearchMode,
  SearchQueryInput,
  SortOption,
  SourceId,
} from "@/types/academic";

const VALID_SOURCES = [
  "openalex",
  "crossref",
  "europepmc",
  "pubmed",
  "arxiv",
  "core",
  "doaj",
  "semanticscholar",
  "laghouat",
] as const;

const VALID_MODES = ["all", "title", "author", "doi", "institution"] as const;

const VALID_TYPES = [
  "all",
  "journal-article",
  "preprint",
  "conference-paper",
  "review",
  "book-chapter",
  "thesis",
  "report",
  "other",
] as const;

const VALID_SORTS = [
  "relevance",
  "date_desc",
  "date_asc",
  "citations_desc",
] as const;

const currentMaxYear = new Date().getFullYear() + 1;

export const searchParamsSchema = z.object({
  q: z
    .string()
    .trim()
    .min(1, "Please enter a scientific topic, keyword, author, or DOI.")
    .max(300, "Search query cannot exceed 300 characters.")
    .transform((val) => val.replace(/[\u0000-\u001F\u007F]/g, " ").trim()),
  mode: z.enum(VALID_MODES).default("all"),
  page: z.coerce.number().int().min(1).max(20).default(1),
  pageSize: z.coerce.number().int().min(5).max(30).default(15),
  yearFrom: z.coerce
    .number()
    .int()
    .min(1800)
    .max(currentMaxYear)
    .optional(),
  yearTo: z.coerce
    .number()
    .int()
    .min(1800)
    .max(currentMaxYear)
    .optional(),
  field: z.string().trim().max(80).optional(),
  type: z.enum(VALID_TYPES).default("all"),
  sources: z
    .string()
    .optional()
    .transform((raw) => {
      if (!raw) return undefined;
      const list = raw
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter((s): s is SourceId =>
          (VALID_SOURCES as readonly string[]).includes(s)
        );
      return list.length > 0 ? Array.from(new Set(list)) : undefined;
    }),
  oa: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((v) => v === "true" || v === "1"),
  peerReviewed: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((v) => v === "true" || v === "1"),
  sort: z.enum(VALID_SORTS).default("relevance"),
});

export function parseSearchQueryFromUrl(
  searchParams: URLSearchParams
): { success: true; data: SearchQueryInput } | { success: false; error: string } {
  const rawObject: Record<string, string> = {};
  for (const [k, v] of searchParams.entries()) {
    if (v !== "") rawObject[k] = v;
  }

  const parsed = searchParamsSchema.safeParse(rawObject);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      success: false,
      error: firstIssue?.message ?? "Invalid search parameters.",
    };
  }

  const d = parsed.data;
  if (d.yearFrom && d.yearTo && d.yearFrom > d.yearTo) {
    return {
      success: false,
      error: "Start year cannot be greater than end year.",
    };
  }

  return {
    success: true,
    data: {
      query: d.q,
      mode: d.mode as SearchMode,
      page: d.page,
      pageSize: d.pageSize,
      filters: {
        yearFrom: d.yearFrom,
        yearTo: d.yearTo,
        field: d.field || undefined,
        publicationType: d.type as PublicationType | "all",
        sources: d.sources,
        openAccessOnly: d.oa,
        peerReviewedOnly: d.peerReviewed,
        sort: d.sort as SortOption,
      },
    },
  };
}
