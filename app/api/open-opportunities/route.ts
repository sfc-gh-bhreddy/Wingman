import { NextResponse } from "next/server";
import { getOpenOpportunities } from "@/lib/data";
import { getCached } from "@/lib/cache";
import { COVERAGE_TTL_MS } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await getCached({
      name: "open-opportunities-v1",
      ttlMs: COVERAGE_TTL_MS,
      loader: getOpenOpportunities,
    });
    return NextResponse.json({ rows }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Failed to load open opportunities: ${message}` }, { status: 500 });
  }
}
