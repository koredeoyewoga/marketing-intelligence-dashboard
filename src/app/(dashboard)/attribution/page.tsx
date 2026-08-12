"use client";

import { useDataset } from "@/components/providers/dataset-provider";
import { useFilters } from "@/store/use-filters";
import { attribution, filterContacts, safeDiv } from "@/lib/metrics";
import { formatNumber, formatPercent } from "@/lib/format";
import { CHANNEL_SERIES, type Channel } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

function AttributionTable({ title, description, rows }: { title: string; description: string; rows: ReturnType<typeof attribution>["firstTouch"] }) {
  const max = Math.max(...rows.map((r) => r.leads), 1);
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2.5">
          {rows.map((r) => (
            <div key={r.source} className="grid grid-cols-[110px_1fr_70px] items-center gap-3">
              <span className="truncate text-xs font-medium text-ink-secondary">{r.label}</span>
              <span className="h-2.5 rounded-full bg-page">
                <span
                  className="block h-2.5 rounded-full"
                  style={{ width: `${(r.leads / max) * 100}%`, background: r.source === "unknown" ? "var(--ink-muted)" : CHANNEL_SERIES[r.source as Channel] }}
                />
              </span>
              <span className="text-right text-xs tabular-nums text-ink-primary">
                {formatNumber(r.leads)} <span className="text-ink-muted">({formatPercent(r.pct, 0)})</span>
              </span>
            </div>
          ))}
          {rows.length === 0 && <p className="text-sm text-ink-muted">Insufficient data to generate this insight.</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function AttributionPage() {
  const dataset = useDataset();
  const filters = useFilters();
  const { firstTouch, lastTouch } = attribution(dataset, filters);
  const leadContacts = filterContacts(dataset, filters).filter((c) => c.lifecycleStage && c.lifecycleStage !== "subscriber");
  const mismatched = leadContacts.filter((c) => c.originalSource !== c.latestSource).length;
  const mismatchRate = safeDiv(mismatched, leadContacts.length);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold text-ink-primary">Lead Source &amp; Attribution</h1>
        <p className="text-sm text-ink-muted">{filters.from} → {filters.to}</p>
      </div>

      <Card className="border-accent/30 bg-[color-mix(in_oklab,var(--accent)_5%,var(--surface-raised))] p-4 text-xs text-ink-secondary">
        <strong className="text-ink-primary">Methodology:</strong> First-touch = the channel that brought the contact to the site for the very
        first time on record. Last-touch = the channel of the session that produced the actual form submission. Both are single-touch models —
        they credit one interaction with the full lead, which overstates that one touch when a real journey spans several channels.{" "}
        {mismatchRate !== null ? (
          <>
            {formatPercent(mismatchRate, 0)} of leads in this period have a first-touch source that differs from their last-touch source
            ({mismatched.toLocaleString()} of {leadContacts.length.toLocaleString()}) — the honest sign that a single-touch view is incomplete.
          </>
        ) : (
          "Insufficient data to generate this insight."
        )}{" "}
        A full multi-touch (linear/time-decay) model would need a persisted, session-linked visitor ID from HubSpot rather than reconstructing
        paths after the fact.
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AttributionTable title="First-Touch Attribution" description="Original source recorded on the contact" rows={firstTouch} />
        <AttributionTable title="Last-Touch Attribution" description="Source of the session that submitted the converting form" rows={lastTouch} />
      </div>
    </div>
  );
}
