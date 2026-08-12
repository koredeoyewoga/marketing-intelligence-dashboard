"use client";

import { useState } from "react";
import { useDataset } from "@/components/providers/dataset-provider";
import { useFilters } from "@/store/use-filters";
import { programmePerformance, filterContacts, type ProgrammeRow } from "@/lib/metrics";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { useSortedRows } from "@/lib/use-sorted-rows";
import { SortHeader } from "@/components/ui/sort-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DrilldownDialog } from "@/components/drilldown/drilldown-dialog";

export default function ProgrammesPage() {
  const dataset = useDataset();
  const filters = useFilters();
  const rows = programmePerformance(dataset, filters);
  const { sorted, sortKey, dir, toggleSort } = useSortedRows<ProgrammeRow>(rows, "leads");
  const [selected, setSelected] = useState<ProgrammeRow | null>(null);

  const selectedContacts = selected
    ? filterContacts(dataset, filters).filter((c) => c.programmeId === selected.programmeId && c.lifecycleStage && c.lifecycleStage !== "subscriber")
    : [];

  const maxLeads = Math.max(...rows.map((r) => r.leads), 1);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold text-ink-primary">Programme Performance</h1>
        <p className="text-sm text-ink-muted">
          Every academic programme currently in the CRM data — no hardcoded list. {filters.from} → {filters.to}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {sorted.map((r) => (
          <Card key={r.programmeId} className="cursor-pointer p-4 hover:border-accent/50" onClick={() => setSelected(r)}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-ink-primary">{r.name}</span>
              <span className="text-xs text-ink-muted">{formatCurrency(r.spend)} spent</span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-page">
              <div className="h-2 rounded-full bg-accent" style={{ width: `${(r.leads / maxLeads) * 100}%` }} />
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2 text-xs">
              <div>
                <div className="text-ink-muted">Traffic</div>
                <div className="font-medium tabular-nums text-ink-primary">{formatNumber(r.traffic)}</div>
              </div>
              <div>
                <div className="text-ink-muted">Leads</div>
                <div className="font-medium tabular-nums text-ink-primary">{formatNumber(r.leads)}</div>
              </div>
              <div>
                <div className="text-ink-muted">Qualified</div>
                <div className="font-medium tabular-nums text-ink-primary">{formatNumber(r.qualifiedLeads)}</div>
              </div>
              <div>
                <div className="text-ink-muted">CPL</div>
                <div className="font-medium tabular-nums text-ink-primary">{formatCurrency(r.cpl)}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Compare Programmes</CardTitle>
            <CardDescription>Sortable — click any row to inspect its leads</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto thin-scroll">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-3 py-2 text-left"><SortHeader label="Programme" active={sortKey === "name"} dir={dir} onClick={() => toggleSort("name")} /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Spend" active={sortKey === "spend"} dir={dir} onClick={() => toggleSort("spend")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Traffic" active={sortKey === "traffic"} dir={dir} onClick={() => toggleSort("traffic")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Inquiries" active={sortKey === "inquiries"} dir={dir} onClick={() => toggleSort("inquiries")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Leads" active={sortKey === "leads"} dir={dir} onClick={() => toggleSort("leads")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Qualified" active={sortKey === "qualifiedLeads"} dir={dir} onClick={() => toggleSort("qualifiedLeads")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Conversion" active={sortKey === "conversionRate"} dir={dir} onClick={() => toggleSort("conversionRate")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="CPL" active={sortKey === "cpl"} dir={dir} onClick={() => toggleSort("cpl")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Cost / Qualified" active={sortKey === "costPerQualifiedLead"} dir={dir} onClick={() => toggleSort("costPerQualifiedLead")} align="right" /></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.programmeId} onClick={() => setSelected(r)} className="cursor-pointer border-b border-border/60 hover:bg-page">
                  <td className="px-3 py-2 font-medium text-ink-primary">{r.name}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.spend)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.traffic)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.inquiries)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.leads)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.qualifiedLeads)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatPercent(r.conversionRate)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.cpl)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.costPerQualifiedLead)}</td>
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
          title={`${selected.name} — Leads`}
          description={`${selectedContacts.length.toLocaleString()} lead(s) for this programme`}
          contacts={selectedContacts}
          dataset={dataset}
        />
      )}
    </div>
  );
}
