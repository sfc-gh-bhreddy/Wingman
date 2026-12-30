"use client";

import * as React from "react";
import { StatusBadge } from "@/components/status-badge";
import { dash, formatDate } from "@/lib/format";
import { regionLabel } from "@/lib/constants";
import { NEAR_CLOSE_DAYS, nearCloseOpportunities, type OpenOpportunity } from "@/lib/open-opportunities";

const TMR_URL = "https://snowflake.elementum.io/services/4860adda-9a4c-460a-8698-2d7884700c55";

/**
 * Open near-close opportunities, shown below the Cap1 deal table. Separate from
 * deal totals, rollups and exports; "Open opportunity" stands in for Cap1 ACV
 * and TTM consumption is intentionally blank.
 */
export function OpenOpportunitiesSection({
  opportunities,
  accountsWithAse,
  error,
}: {
  opportunities: OpenOpportunity[];
  accountsWithAse: Set<string>;
  error: string | null;
}) {
  const [allTypes, setAllTypes] = React.useState(false);
  const rows = React.useMemo(
    () => nearCloseOpportunities(opportunities, new Date(), allTypes),
    [opportunities, allTypes],
  );

  return (
    <section className="flex flex-col gap-3 border-t border-border pt-5" aria-label="Open near-close opportunities">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Open opportunities closing soon ({rows.length})</h2>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <input type="checkbox" checked={allTypes} onChange={(e) => setAllTypes(e.target.checked)} />
          Include renewals and other types
        </label>
      </div>
      <p className="text-xs text-muted-foreground">
        Open opportunities at Negotiation, Deal Imminent or Deal Review expected to close within {NEAR_CLOSE_DAYS} days
        (overdue ones included). Request an ASE TMR before the deal closes. These are not counted in Cap1 deals, ACV or coverage.
      </p>
      {error ? <p role="alert" className="text-xs text-destructive">Open opportunities unavailable: {error}</p> : null}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Account</th>
              <th className="px-3 py-2 text-left font-medium">Stage</th>
              <th className="px-3 py-2 text-left font-medium">Target close</th>
              <th className="px-3 py-2 text-left font-medium">Cap1 ACV</th>
              <th className="px-3 py-2 text-left font-medium">TTM consumption</th>
              <th className="px-3 py-2 text-left font-medium">Region</th>
              <th className="px-3 py-2 text-left font-medium">District</th>
              <th className="px-3 py-2 text-left font-medium">AE</th>
              <th className="px-3 py-2 text-left font-medium">Lead SE</th>
              <th className="px-3 py-2 text-left font-medium">Status</th>
              <th className="px-3 py-2 text-left font-medium">TMR</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.opportunityId} className="border-t border-border">
                <td className="px-3 py-2" title={o.opportunityName ?? undefined}>{dash(o.accountName)}</td>
                <td className="px-3 py-2">{o.stageName}</td>
                <td className="px-3 py-2 whitespace-nowrap">{formatDate(o.closeDate)}</td>
                <td className="px-3 py-2 text-center text-muted-foreground">Open opportunity</td>
                <td className="px-3 py-2" />
                <td className="px-3 py-2">{regionLabel(o.region)}</td>
                <td className="px-3 py-2">{dash(o.district)}</td>
                <td className="px-3 py-2">{dash(o.owner)}</td>
                <td className="px-3 py-2">{dash(o.leadSe)}</td>
                <td className="px-3 py-2">
                  <StatusBadge status={accountsWithAse.has(o.accountId) ? "ASE assigned" : "No ASE"} />
                </td>
                <td className="px-3 py-2">
                  <a
                    href={TMR_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-[12px] font-medium underline decoration-1 underline-offset-2 hover:opacity-70 whitespace-nowrap"
                    style={{ color: "#7cc4f5" }}
                  >
                    Open TMR ↗
                  </a>
                </td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-4 py-6 text-center text-sm text-muted-foreground">
                  No open opportunities closing soon match the current filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
