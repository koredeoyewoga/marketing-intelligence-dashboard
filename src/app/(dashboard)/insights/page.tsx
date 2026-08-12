"use client";

import { useDataset } from "@/components/providers/dataset-provider";
import { useFilters } from "@/store/use-filters";
import { generateInsights, generateAnomalies } from "@/lib/insights";
import { InsightList } from "@/components/insights/insight-list";
import { AnomalyList } from "@/components/insights/anomaly-list";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function InsightsPage() {
  const dataset = useDataset();
  const filters = useFilters();
  const insights = generateInsights(dataset, filters);
  const anomalies = generateAnomalies(dataset, filters);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold text-ink-primary">Insights &amp; Alerts</h1>
        <p className="text-sm text-ink-muted">{filters.from} → {filters.to}</p>
      </div>

      <Card className="border-accent/30 bg-[color-mix(in_oklab,var(--accent)_5%,var(--surface-raised))] p-4 text-xs text-ink-secondary">
        Every line below is generated from the metrics actually computed for this filter selection — nothing here is pre-written copy. A rule
        only fires when its underlying numbers clear a real threshold (enough leads to be meaningful, a genuine prior-period comparison
        available, etc.). When no rule fires, this section says so explicitly rather than manufacturing an observation.
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Executive Insights</CardTitle>
            <CardDescription>Patterns in spend, lead quality, and conversion for the current selection</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <InsightList insights={insights} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Anomaly Detection</CardTitle>
            <CardDescription>Compared against the previous equivalent period, per channel</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <AnomalyList anomalies={anomalies} />
        </CardContent>
      </Card>
    </div>
  );
}
