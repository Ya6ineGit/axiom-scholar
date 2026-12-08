import { NextRequest, NextResponse } from "next/server";
import { executeAggregatedSearch } from "@/lib/search/aggregator";
import { getClientIp, rateLimiter } from "@/lib/security/rateLimiter";
import { parseSearchQueryFromUrl } from "@/lib/security/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const clientIp = getClientIp(request);
  const limitCheck = rateLimiter.check(`search:${clientIp}`);

  if (!limitCheck.allowed) {
    return NextResponse.json(
      {
        error: "Too many search requests. Please wait a moment and try again.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limitCheck.retryAfterSeconds),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  const parsed = parseSearchQueryFromUrl(request.nextUrl.searchParams);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const result = await executeAggregatedSearch(parsed.data);
    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-RateLimit-Remaining": String(limitCheck.remaining),
      },
    });
  } catch (err) {
    console.error("Search route error:", err);
    return NextResponse.json(
      {
        error:
          "Unable to complete academic search right now. Please try again shortly.",
      },
      { status: 500 }
    );
  }
}
