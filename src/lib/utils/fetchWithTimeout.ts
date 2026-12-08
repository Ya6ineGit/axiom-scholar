export class UpstreamApiError extends Error {
  public readonly status: number;
  public readonly isTimeout: boolean;
  public readonly isRateLimit: boolean;

  constructor(
    message: string,
    opts: { status?: number; isTimeout?: boolean; isRateLimit?: boolean } = {}
  ) {
    super(message);
    this.name = "UpstreamApiError";
    this.status = opts.status ?? 500;
    this.isTimeout = Boolean(opts.isTimeout);
    this.isRateLimit = Boolean(opts.isRateLimit);
  }
}

const DEFAULT_TIMEOUT_MS = Math.max(
  2000,
  Number(process.env.API_TIMEOUT_MS ?? 8000)
);

export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers = new Headers(init.headers);
    if (!headers.has("User-Agent")) {
      const mailto =
        process.env.CROSSREF_MAILTO ||
        process.env.OPENALEX_EMAIL ||
        "academic-project@localhost";
      headers.set(
        "User-Agent",
        `AxiomScholar/1.0 (Academic Research Search Engine; mailto:${mailto})`
      );
    }

    const res = await fetch(url, {
      ...init,
      headers,
      signal: controller.signal,
      cache: "no-store",
    });

    if (res.status === 429) {
      throw new UpstreamApiError("Upstream rate limit reached", {
        status: 429,
        isRateLimit: true,
      });
    }

    if (!res.ok) {
      throw new UpstreamApiError(`HTTP ${res.status} ${res.statusText}`, {
        status: res.status,
      });
    }

    return res;
  } catch (err) {
    if (err instanceof UpstreamApiError) {
      throw err;
    }
    if (err instanceof Error && err.name === "AbortError") {
      throw new UpstreamApiError("Request timed out", {
        status: 504,
        isTimeout: true,
      });
    }
    throw new UpstreamApiError(
      err instanceof Error ? err.message : "Network error"
    );
  } finally {
    clearTimeout(timer);
  }
}
