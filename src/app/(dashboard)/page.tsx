"use client";

import Link from "next/link";
import { useDataset } from "@/components/providers/dataset-provider";
import { useFilters } from "@/store/use-filters";
import { computeKpis, computeFunnel } from "@/lib/metrics";
import { generateInsights, generateAnomalies } from "@/lib/insights";
import { KpiCard } from "@/components/kpi/kpi-card";
import { FunnelBars } from "@/components/funnel/funnel-bars";
import { InsightList } from "@/components/insights/insight-list";
import { AnomalyList } from "@/components/insights/anomaly-list";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";

export default function ExecutiveOverviewPage() {
  const dataset = useDataset();
  const filters = useFilters();
  const kpis = computeKpis(dataset, filters);
  const funnel = computeFunnel(dataset, filters);
  const insights = generateInsights(dataset, filters).slice(0, 4);
  const anomalies = generateAnomalies(dataset, filters).slice(0, 3);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold text-ink-primary">Executive Overview</h1>
        <p className="text-sm text-ink-muted">
          How much we spent, what it produced, and what changed — {filters.from} to {filters.to}.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <KpiCard label="Marketing Spend" kpi={kpis.spend} />
        <KpiCard label="Impressions" kpi={kpis.impressions} />
        <KpiCard label="Clicks" kpi={kpis.clicks} />
        <KpiCard label="CTR" kpi={kpis.ctr} />
        <KpiCard label="CPC" kpi={kpis.cpc} />
        <KpiCard label="Website Sessions" kpi={kpis.sessions} />
        <KpiCard label="Leads" kpi={kpis.leads} />
        <KpiCard label="Inquiries" kpi={kpis.inquiries} />
        <KpiCard label="Visitor → Lead Rate" kpi={kpis.visitorToLeadRate} />
        <KpiCard label="Cost Per Lead" kpi={kpis.cpl} />
        <KpiCard label="Qualified Leads" kpi={kpis.qualifiedLeads} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader>
            <div>
              <CardTitle>Marketing Funnel</CardTitle>
              <CardDescription>Volume and stage-to-stage conversion, all channels combined</CardDescription>
            </div>
            <Link href="/funnel" className="text-xs font-medium text-accent hover:underline">
              Full funnel →
            </Link>
          </CardHeader>
          <CardContent>
            <div className="mb-2 flex items-center justify-between rounded-md bg-page px-3 py-2 text-xs text-ink-secondary">
              <span>
                Paid reach: <strong className="text-ink-primary">{formatNumber(funnel.paidReach.impressions)}</strong> impressions →{" "}
                <strong className="text-ink-primary">{formatNumber(funnel.paidReach.clicks)}</strong> clicks
              </span>
              <span className="tabular-nums text-ink-muted">
                CTR {funnel.paidReach.ctr !== null ? `${(funnel.paidReach.ctr * 100).toFixed(1)}%` : "—"}
              </span>
            </div>
            <FunnelBars stages={funnel.stages} />
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Executive Insights</CardTitle>
              <CardDescription>Patterns detected directly from this period&apos;s data</CardDescription>
            </div>
            <Link href="/insights" className="text-xs font-medium text-accent hover:underline">
              All insights →
            </Link>
          </CardHeader>
          <CardContent>
            <InsightList insights={insights} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Anomalies & Alerts</CardTitle>
            <CardDescription>Automated checks against the previous equivalent period</CardDescription>
          </div>
          <Link href="/insights" className="text-xs font-medium text-accent hover:underline">
            View all →
          </Link>
        </CardHeader>
        <CardContent>
          <AnomalyList anomalies={anomalies} />
        </CardContent>
      </Card>
    </div>
  );
}
