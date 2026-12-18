"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { pageUrl, shouldTrackPageView } from "@/lib/usage-validate";
import { trackUsage } from "@/components/use-usage";

/**
 * Records a page_view on first load and on every client-side navigation.
 *
 * Mounted once in the root layout, which wraps every page, so no page needs its
 * own tracking call. Renders nothing.
 */
function Tracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastUrl = useRef<string | null>(null);

  useEffect(() => {
    const url = pageUrl(pathname, searchParams.toString());
    if (!shouldTrackPageView(lastUrl.current, url)) return;
    lastUrl.current = url;
    trackUsage("page_view", { path: url });
  }, [pathname, searchParams]);

  return null;
}

/**
 * useSearchParams needs a Suspense boundary during static rendering; the layout
 * supplies it, so the tracker can never block or break the page it measures.
 */
export function UsageTracker() {
  return <Tracker />;
}
