"use client";

import { useState } from "react";
import { useDataset } from "@/components/providers/dataset-provider";
import { useFilters } from "@/store/use-filters";
import { trendSeries, type Granularity } from "@/lib/metrics";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { TrendChart } from "@/components/charts/trend-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const GRANULARITIES: Granularity[] = ["day", "week", "month", "quarter"];

export default function TrendsPage() {
  const dataset = useDataset();
  const filters = useFilters();
  const [granularity, setGranularity] = useState<Granularity>("week");
  const series = trendSeries(dataset, filters, granularity);

  const charts = [
    { key: "spend", label: "Marketing Spend", fmt: formatCurrency, data: series.map((s) => ({ period: s.period, value: s.spend })) },
    { key: "leads", label: "Leads", fmt: (v: number) => formatNumber(v), data: series.map((s) => ({ period: s.period, value: s.leads })) },
    { key: "cpl", label: "Cost Per Lead", fmt: formatCurrency, data: series.map((s) => ({ period: s.period, value: s.cpl })) },
    { key: "sessions", label: "Website Sessions", fmt: (v: number) => formatNumber(v), data: series.map((s) => ({ period: s.period, value: s.sessions })) },
    { key: "ctr", label: "Click-Through Rate", fmt: (v: number) => formatPercent(v), data: series.map((s) => ({ period: s.period, value: s.ctr })) },
    { key: "conversionRate", label: "Visitor → Lead Conversion", fmt: (v: number) => formatPercent(v), data: series.map((s) => ({ period: s.period, value: s.conversionRate })) },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-ink-primary">Trend Analysis</h1>
          <p className="text-sm text-ink-muted">{filters.from} → {filters.to}</p>
        </div>
        <div className="flex gap-1 rounded-md border border-border-strong bg-surface p-0.5">
          {GRANULARITIES.map((g) => (
            <button
              key={g}
              onClick={() => setGranularity(g)}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium capitalize text-ink-secondary hover:text-ink-primary",
                granularity === g && "bg-accent text-accent-ink hover:text-accent-ink"
              )}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {charts.map((c) => (
          <Card key={c.key}>
            <CardHeader>
              <CardTitle>{c.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <TrendChart data={c.data} valueFormatter={(v) => c.fmt(v)} />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
