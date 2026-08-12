"use client";

import { useState } from "react";
import { useDataset } from "@/components/providers/dataset-provider";
import { useFilters } from "@/store/use-filters";
import { formPerformance, filterContacts, type FormRow } from "@/lib/metrics";
import { formatNumber, formatPercent } from "@/lib/format";
import { useSortedRows } from "@/lib/use-sorted-rows";
import { SortHeader } from "@/components/ui/sort-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DrilldownDialog } from "@/components/drilldown/drilldown-dialog";

export default function FormsPage() {
  const dataset = useDataset();
  const filters = useFilters();
  const rows = formPerformance(dataset, filters);
  const { sorted, sortKey, dir, toggleSort } = useSortedRows<FormRow>(rows, "submissions");
  const [selected, setSelected] = useState<FormRow | null>(null);

  const selectedContacts = selected ? filterContacts(dataset, filters).filter((c) => c.formId === selected.formId) : [];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold text-ink-primary">Form Performance</h1>
        <p className="text-sm text-ink-muted">
          {filters.from} → {filters.to}. Forms converting well below the field average are flagged.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Forms</CardTitle>
          <CardDescription>Views are estimated by splitting each landing page&apos;s tracked form views across the forms hosted on it</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto thin-scroll">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-3 py-2 text-left"><SortHeader label="Form" active={sortKey === "name"} dir={dir} onClick={() => toggleSort("name")} /></th>
                <th className="px-3 py-2 text-left"><SortHeader label="Landing Page" active={sortKey === "landingPageName"} dir={dir} onClick={() => toggleSort("landingPageName")} /></th>
                <th className="px-3 py-2 text-left"><SortHeader label="Programme" active={sortKey === "programmeName"} dir={dir} onClick={() => toggleSort("programmeName")} /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Views" active={sortKey === "views"} dir={dir} onClick={() => toggleSort("views")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Submissions" active={sortKey === "submissions"} dir={dir} onClick={() => toggleSort("submissions")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Conversion" active={sortKey === "conversionRate"} dir={dir} onClick={() => toggleSort("conversionRate")} align="right" /></th>
                <th className="px-3 py-2 text-right"><SortHeader label="Leads" active={sortKey === "leads"} dir={dir} onClick={() => toggleSort("leads")} align="right" /></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.formId} onClick={() => setSelected(r)} className="cursor-pointer border-b border-border/60 hover:bg-page">
                  <td className="px-3 py-2 font-medium text-ink-primary">
                    <div className="flex items-center gap-2">
                      {r.name}
                      {r.lowConversion && <Badge tone="critical">Low conversion</Badge>}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-ink-secondary">{r.landingPageName}</td>
                  <td className="px-3 py-2 text-ink-secondary">{r.programmeName ?? "—"}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.views)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.submissions)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatPercent(r.conversionRate)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.leads)}</td>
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
          description={`${selectedContacts.length.toLocaleString()} submission(s) on this form`}
          contacts={selectedContacts}
          dataset={dataset}
        />
      )}
    </div>
  );
}
