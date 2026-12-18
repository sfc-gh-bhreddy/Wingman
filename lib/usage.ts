import "server-only";
import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { querySnowflake } from "@/lib/snowflake";
import type { UsageEventInput } from "@/lib/usage-types";

/**
 * Wingman usage tracking: one row per page open or tracked action.
 *
 * Exists because WINGMAN_USAGE_EVENTS sat empty — the review tables only ever
 * recorded people who *saved* something, so anyone who simply opened the app
 * was invisible.
 *
 * - SPCS (or USAGE_STORE=snowflake): ACCOUNT_ENGINEERING.WINGMAN.WINGMAN_USAGE_EVENTS.
 *   The app holds INSERT only; SALES_ENGINEER cannot read it back, so one
 *   viewer can never see another's activity.
 * - Local dev default: a JSONL file under .data-cache/ (gitignored, out of the
 *   image). Deliberate — local clicking must not inflate the real counts.
 */

const TABLE = "ACCOUNT_ENGINEERING.WINGMAN.WINGMAN_USAGE_EVENTS";

const DIR = join(process.cwd(), ".data-cache");
const FILE = join(DIR, "usage-events.jsonl");

export function useSnowflakeStore(): boolean {
  const pick = process.env.USAGE_STORE?.toLowerCase();
  if (pick === "snowflake") return true;
  if (pick === "file") return false;
  return existsSync("/snowflake/session/token");
}

/**
 * Writes one event. Resolves even on failure: usage tracking must never be the
 * reason a page breaks.
 */
export async function recordUsageEvent(event: UsageEventInput, userName: string, appVersion: string): Promise<void> {
  try {
    if (useSnowflakeStore()) await insertToSnowflake(event, userName, appVersion);
    else appendToFile(event, userName, appVersion);
  } catch (error) {
    console.error("[usage] write failed", error);
  }
}

async function insertToSnowflake(event: UsageEventInput, userName: string, appVersion: string) {
  // All values go through binds; the table name is a constant. EVENT_TS is set
  // server-side so a wrong client clock can never move an event in time.
  await querySnowflake(
    `INSERT INTO ${TABLE}
       (EVENT_ID, SESSION_ID, EVENT_TS, CLIENT_TS, USER_NAME, EVENT_TYPE, PATH, ACTION, DETAILS, FILTERS, APP_VERSION)
     SELECT UUID_STRING(), ?, CURRENT_TIMESTAMP(), TRY_TO_TIMESTAMP_LTZ(?), ?, ?, ?, ?, TRY_PARSE_JSON(?), TRY_PARSE_JSON(?), ?`,
    {
      binds: [
        event.sessionId,
        event.clientTs,
        userName,
        event.eventType,
        event.path,
        event.action,
        event.details,
        event.filters,
        appVersion,
      ],
    },
  );
}

function appendToFile(event: UsageEventInput, userName: string, appVersion: string) {
  mkdirSync(DIR, { recursive: true });
  const row = {
    ...event,
    eventTs: new Date().toISOString(),
    userName,
    appVersion,
    details: event.details ? JSON.parse(event.details) : null,
    filters: event.filters ? JSON.parse(event.filters) : null,
  };
  appendFileSync(FILE, JSON.stringify(row) + "\n");
}
