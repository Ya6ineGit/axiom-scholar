import { NextRequest, NextResponse } from "next/server";
import { getClientIp, rateLimiter } from "@/lib/security/rateLimiter";
import { fetchWithTimeout } from "@/lib/utils/fetchWithTimeout";
import { cleanAcademicText } from "@/lib/utils/text";

export const dynamic = "force-dynamic";

const CURATED_TOPICS = [
  "CRISPR-Cas9 gene editing off-target effects",
  "Quantum error correction surface codes",
  "Transformer attention mechanisms in protein folding",
  "Climate tipping points Atlantic Meridional Overturning Circulation",
  "mRNA vaccine lipid nanoparticles immunogenicity",
  "Microplastics marine food web bioaccumulation",
  "Topological insulators quantum Hall effect",
  "Alzheimer's disease amyloid beta tau pathology",
  "Perovskite solar cell stability",
  "Federated learning differential privacy",
];

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") || "").trim();
  if (q.length < 2 || q.length > 120) {
    return NextResponse.json({ suggestions: [] }, { status: 200 });
  }

  const clientIp = getClientIp(request);
  const limitCheck = rateLimiter.check(`suggest:${clientIp}`, 60);
  if (!limitCheck.allowed) {
    return NextResponse.json({ suggestions: [] }, { status: 200 });
  }

  const qLower = q.toLowerCase();
  const curatedMatches = CURATED_TOPICS.filter((t) =>
    t.toLowerCase().includes(qLower)
  ).slice(0, 3);

  try {
    const email = process.env.OPENALEX_EMAIL?.trim();
    const params = new URLSearchParams({ q });
    if (email) params.set("mailto", email);

    const res = await fetchWithTimeout(
      `https://api.openalex.org/autocomplete/concepts?${params.toString()}`,
      {},
      2500
    );
    const data = (await res.json()) as {
      results?: Array<{ display_name?: string; hint?: string }>;
    };

    const apiSuggestions = (data.results ?? [])
      .map((r) => cleanAcademicText(r.display_name))
      .filter((s): s is string => Boolean(s));

    const combined = Array.from(
      new Set([...curatedMatches, ...apiSuggestions])
    ).slice(0, 6);

    return NextResponse.json({ suggestions: combined }, { status: 200 });
  } catch {
    return NextResponse.json({ suggestions: curatedMatches }, { status: 200 });
  }
}
