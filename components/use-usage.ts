"use client";

import { MAX_PATH, type UsageEventType } from "@/lib/usage-types";

/**
 * Fire-and-forget usage reporting.
 *
 * Sent immediately rather than buffered: at this app's volume (a handful of
 * users) batching saves nothing, and a 30s buffer loses short visits when the
 * tab closes — exactly the casual opens we're trying to count. `keepalive` lets
 * the request finish even if the page is navigating away.
 */

const SESSION_KEY = "wingman-usage-session";

/** One id per browser tab visit, so events group into a single session. */
function sessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `s-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    // Private mode / storage disabled: still report, just without grouping.
    return "no-session";
  }
}

export interface TrackOptions {
  path?: string;
  action?: string;
  details?: Record<string, unknown>;
  filters?: Record<string, unknown>;
}

export function trackUsage(eventType: UsageEventType, options: TrackOptions = {}): void {
  if (typeof window === "undefined") return;
  try {
    const path = (options.path ?? window.location.pathname + window.location.search).slice(0, MAX_PATH);
    const body = JSON.stringify({
      eventType,
      sessionId: sessionId(),
      clientTs: new Date().toISOString(),
      path,
      action: options.action ?? null,
      details: options.details ?? null,
      filters: options.filters ?? null,
    });
    void fetch("/api/usage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Tracking is never allowed to interrupt what the user was doing.
  }
}
