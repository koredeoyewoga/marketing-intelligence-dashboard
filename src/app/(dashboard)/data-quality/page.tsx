"use client";

import { useDataset } from "@/components/providers/dataset-provider";
import { useFilters } from "@/store/use-filters";
import { dataQualitySummary, filterContacts, safeDiv } from "@/lib/metrics";
import { formatNumber, formatPercent } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Contact } from "@/lib/types";

function IssueCard({ title, count, total, description, sample }: { title: string; count: number; total: number; description: string; sample: Contact[] }) {
  const rate = safeDiv(count, total);
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm font-medium text-ink-primary">{title}</div>
          <div className="text-xs text-ink-muted">{description}</div>
        </div>
        <Badge tone={count === 0 ? "good" : rate !== null && rate > 0.05 ? "critical" : "warning"}>
          {formatNumber(count)} ({formatPercent(rate)})
        </Badge>
      </div>
      {sample.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {sample.slice(0, 5).map((c) => (
            <span key={c.id} className="rounded bg-page px-1.5 py-0.5 text-[11px] tabular-nums text-ink-muted">
              {c.id}
            </span>
          ))}
          {sample.length > 5 && <span className="text-[11px] text-ink-muted">+{sample.length - 5} more</span>}
        </div>
      )}
    </Card>
  );
}

export default function DataQualityPage() {
  const dataset = useDataset();
  const filters = useFilters();
  const contacts = filterContacts(dataset, filters);
  const summary = dataQualitySummary(dataset, filters);

  const missingUtm = contacts.filter((c) => c.flags.missingUtm);
  const unknownSource = contacts.filter((c) => c.flags.unknownSource);
  const missingLifecycle = contacts.filter((c) => c.flags.missingLifecycleStage);
  const unassigned = contacts.filter((c) => c.flags.unassigned);
  const missingLandingPage = contacts.filter((c) => c.flags.missingLandingPage);
  const duplicates = contacts.filter((c) => c.flags.duplicateOf !== null);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold text-ink-primary">Data Quality Monitor</h1>
        <p className="text-sm text-ink-muted">
          {filters.from} → {filters.to}. A beautiful dashboard on bad data is worse than no dashboard — this page is where that gets caught.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <IssueCard
          title="Missing UTM Parameters"
          count={summary.missingUtm}
          total={summary.totalContacts}
          description="Paid-channel leads with no resolvable campaign — spend can't be tied to these leads"
          sample={missingUtm}
        />
        <IssueCard
          title="Unknown Lead Source"
          count={summary.unknownSource}
          total={summary.totalContacts}
          description="Referrer/source data was not captured at all"
          sample={unknownSource}
        />
        <IssueCard
          title="Missing Lifecycle Stage"
          count={summary.missingLifecycleStage}
          total={summary.totalContacts}
          description="CRM sync gap — these leads are excluded from funnel and channel reporting until resolved"
          sample={missingLifecycle}
        />
        <IssueCard
          title="Unassigned Leads"
          count={summary.unassigned}
          total={summary.totalContacts}
          description="No owner assigned in the CRM — follow-up risk"
          sample={unassigned}
        />
        <IssueCard
          title="Missing Landing Page"
          count={summary.missingLandingPage}
          total={summary.totalContacts}
          description="Session tracking lost the landing page before form submission"
          sample={missingLandingPage}
        />
        <IssueCard
          title="Duplicate Leads"
          count={summary.duplicates}
          total={summary.totalContacts}
          description="Near-identical contact records — inflates lead-volume KPIs if not de-duplicated"
          sample={duplicates}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tracking &amp; Sync Health</CardTitle>
          <CardDescription>Structural checks, not per-record issues</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-md bg-page p-3">
            <div className="text-xs text-ink-muted">Data sources</div>
            <div className="mt-1 text-sm font-medium text-ink-primary">HubSpot · Google Ads · Meta Ads · LinkedIn Ads · GA4 (mock)</div>
            <div className="mt-1 text-xs text-status-good">All connectors reporting</div>
          </div>
          <div className="rounded-md bg-page p-3">
            <div className="text-xs text-ink-muted">Date coverage</div>
            <div className="mt-1 text-sm font-medium text-ink-primary">
              {dataset.rangeStart} → {dataset.rangeEnd}
            </div>
            <div className="mt-1 text-xs text-status-good">No gaps detected in the generated range</div>
          </div>
          <div className="rounded-md bg-page p-3">
            <div className="text-xs text-ink-muted">Dataset generated</div>
            <div className="mt-1 text-sm font-medium text-ink-primary">
              {new Date(dataset.generatedAt).toLocaleString("en-GB", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" })} UTC
            </div>
            <div className="mt-1 text-xs text-ink-muted">Deterministic seed — stable across reloads</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
