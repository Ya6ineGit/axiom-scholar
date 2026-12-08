import { NextResponse } from "next/server";
import { searchCache } from "@/lib/cache/searchCache";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "axiom-scholar",
      cacheEntries: searchCache.size(),
      configuredOptionalKeys: {
        openAlexPolitePool: Boolean(process.env.OPENALEX_EMAIL?.trim()),
        crossrefPolitePool: Boolean(process.env.CROSSREF_MAILTO?.trim()),
        ncbiApiKey: Boolean(process.env.NCBI_API_KEY?.trim()),
        coreApiKey: Boolean(process.env.CORE_API_KEY?.trim()),
        semanticScholarApiKey: Boolean(
          process.env.SEMANTIC_SCHOLAR_API_KEY?.trim()
        ),
      },
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
