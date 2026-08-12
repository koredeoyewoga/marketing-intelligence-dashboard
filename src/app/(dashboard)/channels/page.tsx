"use client";

import { useMemo, useState } from "react";
import { useDataset } from "@/components/providers/dataset-provider";
import { useFilters } from "@/store/use-filters";
import { channelPerformance, filterContacts, sumBy, type ChannelRow } from "@/lib/metrics";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { CHANNEL_SERIES } from "@/lib/types";
import { useSortedRows } from "@/lib/use-sorted-rows";
import { SortHeader } from "@/components/ui/sort-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DrilldownDialog } from "@/components/drilldown/drilldown-dialog";

export default function ChannelsPage() {
  const dataset = useDataset();
  const filters = useFilters();
  const rows = channelPerformance(dataset, filters);
  const { sorted, sortKey, dir, toggleSort } = useSortedRows<ChannelRow>(rows, "spend");
  const [selected, setSelected] = useState<ChannelRow | null>(null);

  const flags = useMemo(() => {
    const withCpl = rows.filter((r) => r.cpl !== null);
    const withConv = rows.filter((r) => r.conversionRate !== null);
    const bestCpl = withCpl.length ? withCpl.reduce((a, b) => (a.cpl! < b.cpl! ? a : b)) : null;
    const worstCpl = withCpl.length ? withCpl.reduce((a, b) => (a.cpl! > b.cpl! ? a : b)) : null;
    const bestConv = withConv.length ? withConv.reduce((a, b) => (a.conversionRate! > b.conversionRate! ? a : b)) : null;
    const highestVolume = rows.length ? rows.reduce((a, b) => (a.leads > b.leads ? a : b)) : null;
    const avgConv = withConv.length ? sumBy(withConv, (r) => r.conversionRate!) / withConv.length : null;
    return { bestCpl, worstCpl, bestConv, highestVolume, avgConv };
  }, [rows]);

  const selectedContacts = selected
    ? filterContacts(dataset, filters).filter((c) => c.latestSource === selected.channel && c.lifecycleStage && c.lifecycleStage !== "subscriber")
    : [];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold text-ink-primary">Channel Performance</h1>
        <p className="text-sm text-ink-muted">Sort any column. Highlights show the best and worst performers at a glance.</p>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>All Channels</CardTitle>
            <CardDescription>{filters.from} → {filters.to}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto thin-scroll">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-3 py-2 text-left"><SortHeader label="Channel" active={sortKey === "label"} dir={dir} onClick={() => toggleSort("label")} /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Spend" active={sortKey === "spend"} dir={dir} onClick={() => toggleSort("spend")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Impressions" active={sortKey === "impressions"} dir={dir} onClick={() => toggleSort("impressions")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Clicks" active={sortKey === "clicks"} dir={dir} onClick={() => toggleSort("clicks")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="CTR" active={sortKey === "ctr"} dir={dir} onClick={() => toggleSort("ctr")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="CPC" active={sortKey === "cpc"} dir={dir} onClick={() => toggleSort("cpc")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Sessions" active={sortKey === "sessions"} dir={dir} onClick={() => toggleSort("sessions")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Leads" active={sortKey === "leads"} dir={dir} onClick={() => toggleSort("leads")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="CPL" active={sortKey === "cpl"} dir={dir} onClick={() => toggleSort("cpl")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Conversion" active={sortKey === "conversionRate"} dir={dir} onClick={() => toggleSort("conversionRate")} align="right" /></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => {
                const isBestCpl = flags.bestCpl?.channel === r.channel;
                const isWorstCpl = flags.worstCpl?.channel === r.channel && r.cpl !== null;
                const isBestConv = flags.bestConv?.channel === r.channel;
                const isHighestVolume = flags.highestVolume?.channel === r.channel;
                const underperforming = r.spend > 0 && flags.avgConv !== null && r.conversionRate !== null && r.conversionRate < flags.avgConv * 0.5;
                return (
                  <tr
                    key={r.channel}
                    onClick={() => setSelected(r)}
                    className="cursor-pointer border-b border-border/60 hover:bg-page"
                  >
                    <td className="px-3 py-2">
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: r.channel === "unknown" ? "var(--ink-muted)" : CHANNEL_SERIES[r.channel] }}
                        />
                        {r.label}
                        {isHighestVolume && <Badge tone="accent">Highest Volume</Badge>}
                        {underperforming && <Badge tone="warning">Underperforming</Badge>}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.spend)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.impressions)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.clicks)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatPercent(r.ctr)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.cpc)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.sessions)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.leads)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        {formatCurrency(r.cpl)}
                        {isBestCpl && <Badge tone="good">Best</Badge>}
                        {isWorstCpl && <Badge tone="critical">Highest</Badge>}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        {formatPercent(r.conversionRate)}
                        {isBestConv && <Badge tone="good">Best</Badge>}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {selected && (
        <DrilldownDialog
          open={!!selected}
          onOpenChange={(open) => !open && setSelected(null)}
          title={`${selected.label} — Leads`}
          description={`${selectedContacts.length.toLocaleString()} lead(s) attributed to ${selected.label}`}
          contacts={selectedContacts}
          dataset={dataset}
        />
      )}
    </div>
  );
}
