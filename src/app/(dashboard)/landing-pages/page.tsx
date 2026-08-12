"use client";

import { useMemo, useState } from "react";
import { useDataset } from "@/components/providers/dataset-provider";
import { useFilters } from "@/store/use-filters";
import { landingPagePerformance, filterContacts, sumBy, type LandingPageRow } from "@/lib/metrics";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { useSortedRows } from "@/lib/use-sorted-rows";
import { SortHeader } from "@/components/ui/sort-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DrilldownDialog } from "@/components/drilldown/drilldown-dialog";

export default function LandingPagesPage() {
  const dataset = useDataset();
  const filters = useFilters();
  const rows = landingPagePerformance(dataset, filters);
  const { sorted, sortKey, dir, toggleSort } = useSortedRows<LandingPageRow>(rows, "sessions");
  const [selected, setSelected] = useState<LandingPageRow | null>(null);

  const selectedContacts = selected
    ? filterContacts(dataset, filters).filter((c) => c.landingPageId === selected.landingPageId && c.lifecycleStage && c.lifecycleStage !== "subscriber")
    : [];

  const { avgConv, avgSessions } = useMemo(() => {
    const withConv = rows.filter((r) => r.conversionRate !== null && r.sessions >= 20);
    return {
      avgConv: withConv.length ? sumBy(withConv, (r) => r.conversionRate!) / withConv.length : null,
      avgSessions: rows.length ? sumBy(rows, (r) => r.sessions) / rows.length : null,
    };
  }, [rows]);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold text-ink-primary">Landing Page Performance</h1>
        <p className="text-sm text-ink-muted">{filters.from} → {filters.to}. High-traffic, low-conversion pages are flagged for review.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Landing Pages</CardTitle>
          <CardDescription>Sortable — click a row to see its leads</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto thin-scroll">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-3 py-2 text-left"><SortHeader label="Page" active={sortKey === "name"} dir={dir} onClick={() => toggleSort("name")} /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Sessions" active={sortKey === "sessions"} dir={dir} onClick={() => toggleSort("sessions")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Engagement" active={sortKey === "engagementRate"} dir={dir} onClick={() => toggleSort("engagementRate")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Form Views" active={sortKey === "formViews"} dir={dir} onClick={() => toggleSort("formViews")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Leads" active={sortKey === "leads"} dir={dir} onClick={() => toggleSort("leads")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Conversion" active={sortKey === "conversionRate"} dir={dir} onClick={() => toggleSort("conversionRate")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="CPL" active={sortKey === "cpl"} dir={dir} onClick={() => toggleSort("cpl")} align="right" /></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => {
                const flagged =
                  avgConv !== null && avgSessions !== null && r.sessions >= avgSessions * 1.15 && r.conversionRate !== null && r.conversionRate < avgConv * 0.65;
                return (
                  <tr key={r.landingPageId} onClick={() => setSelected(r)} className="cursor-pointer border-b border-border/60 hover:bg-page">
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-ink-primary">{r.name}</span>
                        {flagged && <Badge tone="warning">High traffic, low conversion</Badge>}
                      </div>
                      <div className="text-xs text-ink-muted">{r.path}</div>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.sessions)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatPercent(r.engagementRate)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.formViews)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.leads)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatPercent(r.conversionRate)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.cpl)}</td>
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
          title={selected.name}
          description={`${selectedContacts.length.toLocaleString()} lead(s) from this landing page`}
          contacts={selectedContacts}
          dataset={dataset}
        />
      )}
    </div>
  );
}
