import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { recordUsageEvent } from "@/lib/usage";
import { UsageInputError, validateEvent } from "@/lib/usage-validate";
import { getUserContext } from "@/lib/data";
import { APP_VERSION } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * Who is using the app. On SPCS the service runs as itself, so use the signed-in
 * viewer that Snowflake ingress passes in Sf-Context-Current-User — verified in
 * prod, where this header produced real logins on the review tables. Locally,
 * fall back to the connected Snowflake user.
 */
async function resolveUserName(): Promise<string> {
  const viewer = (await headers()).get("sf-context-current-user")?.trim();
  if (viewer) return viewer.slice(0, 256);
  const ctx = await getUserContext().catch(() => null);
  return ctx?.login || ctx?.displayName || "unknown";
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: NO_STORE });
  }

  let event;
  try {
    event = validateEvent(body);
  } catch (error) {
    if (error instanceof UsageInputError) {
      return NextResponse.json({ error: error.message }, { status: 400, headers: NO_STORE });
    }
    return NextResponse.json({ error: "Invalid event." }, { status: 400, headers: NO_STORE });
  }

  // recordUsageEvent never throws; a tracking outage must not surface to the UI.
  await recordUsageEvent(event, await resolveUserName(), APP_VERSION);
  return new NextResponse(null, { status: 204, headers: NO_STORE });
}
