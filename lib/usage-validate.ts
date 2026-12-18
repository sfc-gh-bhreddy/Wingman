import { MAX_ACTION, MAX_PATH, USAGE_EVENT_TYPES, type UsageEventInput } from "./usage-types.ts";

/**
 * Pure validation + URL helpers for usage tracking.
 *
 * Kept free of `server-only` and of any Snowflake import so it can be unit
 * tested directly and shared by the API route and the client tracker.
 */

export class UsageInputError extends Error {}

function str(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

/** Keeps VARIANT payloads small and serialisable; anything odd becomes null. */
export function toJson(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object") return null;
  try {
    const text = JSON.stringify(value);
    if (!text || text === "{}" || text.length > 4000) return null;
    return text;
  } catch {
    return null;
  }
}

/** Validates untrusted POST input; throws UsageInputError with a short message. */
export function validateEvent(input: unknown): UsageEventInput {
  const raw = (input ?? {}) as Record<string, unknown>;
  const eventType = str(raw.eventType, 64);
  if (!eventType || !(USAGE_EVENT_TYPES as readonly string[]).includes(eventType)) {
    throw new UsageInputError("Invalid event type.");
  }
  const sessionId = str(raw.sessionId, 64);
  if (!sessionId) throw new UsageInputError("Missing session id.");

  // The browser clock is recorded as a reported value, never used as event time.
  let clientTs: string | null = null;
  const rawTs = str(raw.clientTs, 40);
  if (rawTs && !Number.isNaN(Date.parse(rawTs))) clientTs = new Date(rawTs).toISOString();

  return {
    eventType: eventType as UsageEventInput["eventType"],
    sessionId,
    clientTs,
    path: str(raw.path, MAX_PATH),
    action: str(raw.action, MAX_ACTION),
    details: toJson(raw.details),
    filters: toJson(raw.filters),
  };
}

/** The tracked URL for a navigation: pathname plus any query string. */
export function pageUrl(pathname: string, query: string): string {
  return query ? `${pathname}?${query}` : pathname;
}

/**
 * True when a page_view should fire. Suppresses React strict-mode's double
 * effect run and re-renders that don't change the URL, which would otherwise
 * inflate counts with phantom opens.
 */
export function shouldTrackPageView(lastUrl: string | null, nextUrl: string): boolean {
  return lastUrl !== nextUrl;
}
