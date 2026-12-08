const DOI_REGEX = /(?:https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/[-._;()/:A-Z0-9]+)/i;

/**
 * Normalizes a DOI string by stripping resolver prefixes and trailing punctuation.
 */
export function normalizeDoi(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const match = trimmed.match(DOI_REGEX);
  if (!match?.[1]) return null;
  return match[1].replace(/[.,;)\]]+$/, "").toLowerCase();
}

/**
 * Detects whether a search query is a DOI.
 */
export function extractDoiFromQuery(query: string): string | null {
  const trimmed = query.trim();
  if (/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)?10\.\d{4,9}\//i.test(trimmed)) {
    return normalizeDoi(trimmed.replace(/^doi:\s*/i, ""));
  }
  return null;
}

/**
 * Strips JATS/XML/HTML tags and decodes common HTML entities safely into plain text.
 * External API strings are never executed or rendered as raw HTML.
 */
export function cleanAcademicText(raw?: string | null): string | null {
  if (!raw) return null;
  const withoutTags = raw
    .replace(/<jats:title[^>]*>.*?<\/jats:title>/gi, " ")
    .replace(/<[^>]+>/g, " ");

  const decoded = withoutTags
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 31 && code < 65535
        ? String.fromCharCode(code)
        : " ";
    });

  const normalized = decoded.replace(/\s+/g, " ").trim();
  return normalized.length > 0 ? normalized : null;
}

/**
 * Reconstructs plain text abstract from OpenAlex's abstract_inverted_index.
 */
export function reconstructInvertedIndex(
  invertedIndex?: Record<string, number[]> | null
): string | null {
  if (!invertedIndex || typeof invertedIndex !== "object") return null;

  const words: [number, string][] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (typeof pos === "number" && pos >= 0 && pos < 10000) {
        words.push([pos, word]);
      }
    }
  }

  if (words.length === 0) return null;
  words.sort((a, b) => a[0] - b[0]);
  return cleanAcademicText(words.map(([, w]) => w).join(" "));
}

/**
 * Ensures an outbound link uses http: or https: and never javascript: or data:.
 */
export function sanitizeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Normalizes a title for fuzzy duplicate detection across databases.
 */
export function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Normalizes an arXiv identifier by removing version suffix (e.g. v1, v2).
 */
export function normalizeArxivId(raw?: string | null): string | null {
  if (!raw) return null;
  const match = raw.match(/([a-z\-]+(?:\.[a-z\-]+)?\/\d{7}|\d{4}\.\d{4,5})(?:v\d+)?/i);
  return match?.[1] ? match[1].toLowerCase() : null;
}

/**
 * Parses a year safely within valid scholarly bounds.
 */
export function parseValidYear(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isInteger(raw)) {
    return raw >= 1500 && raw <= new Date().getFullYear() + 1 ? raw : null;
  }
  if (typeof raw === "string") {
    const match = raw.match(/\b(1[5-9]\d{2}|20\d{2})\b/);
    if (match?.[1]) {
      const y = Number(match[1]);
      return y >= 1500 && y <= new Date().getFullYear() + 1 ? y : null;
    }
  }
  return null;
}
