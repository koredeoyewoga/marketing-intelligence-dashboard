"use client";

import { useState } from "react";
import { useDataset } from "@/components/providers/dataset-provider";
import { useFilters } from "@/store/use-filters";
import { computeFunnel, contactsForFunnelStage, type FunnelStage } from "@/lib/metrics";
import { FunnelBars } from "@/components/funnel/funnel-bars";
import { DrilldownDialog } from "@/components/drilldown/drilldown-dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatNumber, formatPercent } from "@/lib/format";

const DRILLABLE = new Set(["form_submissions", "inquiries", "leads", "qualified_leads", "converted_leads"]);

export default function FunnelPage() {
  const dataset = useDataset();
  const filters = useFilters();
  const funnel = computeFunnel(dataset, filters);
  const [selected, setSelected] = useState<FunnelStage | null>(null);

  const drilldownContacts = selected ? contactsForFunnelStage(dataset, filters, selected.key) : [];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold text-ink-primary">Marketing Funnel</h1>
        <p className="text-sm text-ink-muted">
          Advertising → Website Engagement → Inquiry → Lead → Lifecycle Progression → Conversion.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Paid Reach</CardTitle>
            <CardDescription>Impressions and clicks are paid-only — the site funnel below includes every channel</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-ink-muted">Impressions</div>
              <div className="text-xl font-semibold tabular-nums text-ink-primary">{formatNumber(funnel.paidReach.impressions)}</div>
            </div>
            <div>
              <div className="text-xs text-ink-muted">Clicks</div>
              <div className="text-xl font-semibold tabular-nums text-ink-primary">{formatNumber(funnel.paidReach.clicks)}</div>
            </div>
            <div>
              <div className="text-xs text-ink-muted">Click-Through Rate</div>
              <div className="text-xl font-semibold tabular-nums text-ink-primary">{formatPercent(funnel.paidReach.ctr)}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Site &amp; Lifecycle Funnel</CardTitle>
            <CardDescription>All channels combined. Click a stage with an underline-worthy record set to see the underlying leads.</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <FunnelBars
            stages={funnel.stages}
            onSelect={(stage) => {
              if (DRILLABLE.has(stage.key)) setSelected(stage);
            }}
          />
          <p className="mt-3 text-xs text-ink-muted">
            Sessions and Landing Page Visits come from aggregate website analytics and have no individual record to drill into — Form
            Submissions through Converted Leads are backed by CRM contact records and are clickable.
          </p>
        </CardContent>
      </Card>

      {selected && (
        <DrilldownDialog
          open={!!selected}
          onOpenChange={(open) => !open && setSelected(null)}
          title={selected.label}
          description={`${drilldownContacts.length.toLocaleString()} record(s) in this stage for ${filters.from} → ${filters.to}`}
          contacts={drilldownContacts}
          dataset={dataset}
        />
      )}
    </div>
  );
}
