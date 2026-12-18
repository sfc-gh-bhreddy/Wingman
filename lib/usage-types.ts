/**
 * Shared usage-tracking types. Deliberately free of server-only imports so the
 * client tracker and the server writer agree on one vocabulary.
 */

export const USAGE_EVENT_TYPES = [
  /** A page was opened (fires on first load and every client-side navigation). */
  "page_view",
  /** A CSV download was triggered. */
  "export",
  /** The TMR draft drawer was opened. */
  "tmr_drawer",
  /** An account review status was saved. */
  "status_save",
  /** A region/quarter filter was changed. */
  "filter_change",
] as const;

export type UsageEventType = (typeof USAGE_EVENT_TYPES)[number];

export const MAX_PATH = 512;
export const MAX_ACTION = 128;

/** A validated event, ready to write. */
export interface UsageEventInput {
  eventType: UsageEventType;
  sessionId: string;
  clientTs: string | null;
  path: string | null;
  action: string | null;
  /** Pre-serialised JSON (or null) for the DETAILS VARIANT column. */
  details: string | null;
  /** Pre-serialised JSON (or null) for the FILTERS VARIANT column. */
  filters: string | null;
}
