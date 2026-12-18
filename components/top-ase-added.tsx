"use client";

import Link from "next/link";
import { Gauge } from "lucide-react";
import { useCoverage } from "@/components/coverage-provider";
import { byDistrict, bySeManager, type RollupRow } from "@/lib/aggregate";
import { pct1 } from "@/lib/format";

function isPlaceholder(key: string): boolean {
  return key.startsWith("(");
}

function topCoverage(rows: RollupRow[]): RollupRow[] {
  return rows.filter((r) => !isPlaceholder(r.key)).slice(0, 3);
}

function TopList({ title, rows, hrefFor, empty }: {
  title: string;
  rows: RollupRow[] | null;
  hrefFor: (key: string) => string;
  empty: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 min-w-0">
      <h3 className="text-sm font-semibold">{title}</h3>
      {rows === null ? (
        <p role="status" className="mt-3 text-sm text-muted-foreground">Loading...</p>
      ) : rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-3 flex flex-col divide-y divide-border">
          {rows.map((row) => (
            <li key={row.key} className="flex items-center justify-between gap-3 py-2 text-sm">
              <Link href={hrefFor(row.key)} className="truncate text-primary hover:underline">{row.key}</Link>
              <span className="shrink-0 tabular-nums font-semibold">
                {pct1(row.pctAnyAse)}{" "}
                <span className="font-normal text-muted-foreground">({row.covered} of {row.deals})</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function TopAseAdded() {
  const { quarterDeals, loading } = useCoverage();
  const districts = loading ? null : topCoverage(byDistrict(quarterDeals));
  const sems = loading ? null : topCoverage(bySeManager(quarterDeals));

  return (
    <section aria-label="Top ASE coverage" className="mt-5 flex flex-col gap-3">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Gauge className="size-4 text-primary" aria-hidden="true" />
          Top ASE coverage
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">Top 3 by ASE coverage (share of Cap1 deals with any ASE). Region and quarter filters apply.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TopList title="Top 3 districts" rows={districts} empty="No deals in this scope."
          hrefFor={(key) => `/uncovered?${new URLSearchParams({ district: key })}`} />
        <TopList title="Top 3 SEMs" rows={sems} empty="No deals in this scope."
          hrefFor={(key) => `/uncovered?${new URLSearchParams({ sem: key })}`} />
      </div>
    </section>
  );
}
