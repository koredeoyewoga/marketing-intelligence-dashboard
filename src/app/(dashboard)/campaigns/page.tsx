"use client";

import { useMemo, useState } from "react";
import { useDataset } from "@/components/providers/dataset-provider";
import { useFilters } from "@/store/use-filters";
import { campaignPerformance, filterContacts, type CampaignRow } from "@/lib/metrics";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { CHANNEL_LABELS, CHANNEL_SERIES } from "@/lib/types";
import { useSortedRows } from "@/lib/use-sorted-rows";
import { SortHeader } from "@/components/ui/sort-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DrilldownDialog } from "@/components/drilldown/drilldown-dialog";

function TopList({ title, rows, valueFn, formatFn }: { title: string; rows: CampaignRow[]; valueFn: (r: CampaignRow) => number | null; formatFn: (v: number | null) => string }) {
  const top = [...rows]
    .filter((r) => valueFn(r) !== null)
    .sort((a, b) => (valueFn(b) ?? 0) - (valueFn(a) ?? 0))
    .slice(0, 10);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-1.5">
          {top.map((r, i) => (
            <li key={r.campaignId} className="flex items-center justify-between gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span className="w-4 shrink-0 text-xs text-ink-muted tabular-nums">{i + 1}</span>
                <span className="truncate text-ink-secondary">{r.name}</span>
              </span>
              <span className="shrink-0 font-medium tabular-nums text-ink-primary">{formatFn(valueFn(r))}</span>
            </li>
          ))}
          {top.length === 0 && <li className="text-sm text-ink-muted">No qualifying campaigns.</li>}
        </ol>
      </CardContent>
    </Card>
  );
}

export default function CampaignsPage() {
  const dataset = useDataset();
  const filters = useFilters();
  const rows = campaignPerformance(dataset, filters);
  const { sorted, sortKey, dir, toggleSort } = useSortedRows<CampaignRow>(rows, "spend");
  const [selected, setSelected] = useState<CampaignRow | null>(null);

  const costEfficiency = useMemo(() => rows.filter((r) => r.cpl !== null), [rows]);

  const selectedContacts = selected ? filterContacts(dataset, filters).filter((c) => c.latestCampaignId === selected.campaignId) : [];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold text-ink-primary">Campaign Performance</h1>
        <p className="text-sm text-ink-muted">{filters.from} → {filters.to}. Click a row to see its leads.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <TopList title="Top 10 by Leads" rows={rows} valueFn={(r) => r.leads} formatFn={formatNumber} />
        <TopList title="Top 10 by Conversion Rate" rows={rows.filter((r) => r.leads >= 3)} valueFn={(r) => r.conversionRate} formatFn={formatPercent} />
        <TopList
          title="Top 10 by Cost Efficiency"
          rows={costEfficiency}
          valueFn={(r) => (r.cpl !== null ? -r.cpl : null)}
          formatFn={(v) => (v === null ? "—" : formatCurrency(-v))}
        />
        <TopList title="Highest Spend" rows={rows} valueFn={(r) => r.spend} formatFn={formatCurrency} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Campaigns</CardTitle>
          <CardDescription>{rows.length} campaigns with activity in range</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto thin-scroll">
          <table className="w-full min-w-[1000px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-3 py-2 text-left"><SortHeader label="Campaign" active={sortKey === "name"} dir={dir} onClick={() => toggleSort("name")} /></th>
                <th className="px-3 py-2 text-left"><SortHeader label="Channel" active={sortKey === "channel"} dir={dir} onClick={() => toggleSort("channel")} /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Spend" active={sortKey === "spend"} dir={dir} onClick={() => toggleSort("spend")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="CTR" active={sortKey === "ctr"} dir={dir} onClick={() => toggleSort("ctr")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="CPC" active={sortKey === "cpc"} dir={dir} onClick={() => toggleSort("cpc")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Sessions" active={sortKey === "sessions"} dir={dir} onClick={() => toggleSort("sessions")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Leads" active={sortKey === "leads"} dir={dir} onClick={() => toggleSort("leads")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Qualified" active={sortKey === "qualifiedLeads"} dir={dir} onClick={() => toggleSort("qualifiedLeads")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="CPL" active={sortKey === "cpl"} dir={dir} onClick={() => toggleSort("cpl")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Conversion" active={sortKey === "conversionRate"} dir={dir} onClick={() => toggleSort("conversionRate")} align="right" /></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.campaignId} onClick={() => setSelected(r)} className="cursor-pointer border-b border-border/60 hover:bg-page">
                  <td className="max-w-[220px] truncate px-3 py-2">{r.name}</td>
                  <td className="px-3 py-2">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ background: CHANNEL_SERIES[r.channel] }} />
                      {CHANNEL_LABELS[r.channel]}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.spend)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatPercent(r.ctr)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.cpc)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.sessions)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.leads)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.qualifiedLeads)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.cpl)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatPercent(r.conversionRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {selected && (
        <DrilldownDialog
          open={!!selected}
          onOpenChange={(open) => !open && setSelected(null)}
          title={selected.name}
          description={`${selectedContacts.length.toLocaleString()} record(s) attributed to this campaign`}
          contacts={selectedContacts}
          dataset={dataset}
        />
      )}
    </div>
  );
}
