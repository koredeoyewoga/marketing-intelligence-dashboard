// Rule-based Executive Insights + Anomaly Detection (spec sections 13 & 14).
//
// Every insight/anomaly text here is assembled from numbers actually computed
// by metrics.ts for the current filter selection — nothing is pre-written
// copy. If a rule's precondition isn't met (not enough data, no comparable
// prior period, too few leads to be statistically meaningful), it is simply
// skipped rather than padded with a made-up observation. When a section ends
// up with nothing to say, callers show "Insufficient data to generate this
// insight." rather than an empty panel pretending everything is fine.

import type { Dataset } from "./types";
import type { FilterState } from "./filters";
import { previousPeriod, daysInclusive } from "./filters";
import {
  channelPerformance,
  programmePerformance,
  landingPagePerformance,
  dataQualitySummary,
  sumBy,
  type ChannelRow,
} from "./metrics";
import { formatCurrency, formatNumber, formatPercent } from "./format";

export interface Insight {
  id: string;
  text: string;
  tone: "positive" | "watch" | "neutral";
}

export type AnomalySeverity = "warning" | "serious" | "critical";

export interface Anomaly {
  id: string;
  title: string;
  description: string;
  severity: AnomalySeverity;
}

function average(values: number[]): number | null {
  if (!values.length) return null;
  return sumBy(values, (v) => v) / values.length;
}

// ---------------------------------------------------------------------------
// Executive Insights
// ---------------------------------------------------------------------------
export function generateInsights(dataset: Dataset, f: FilterState): Insight[] {
  const insights: Insight[] = [];
  const channels = channelPerformance(dataset, f);
  const programmes = programmePerformance(dataset, f).filter((p) => p.leads >= 3);
  const landingPages = landingPagePerformance(dataset, f).filter((l) => l.sessions >= 20);

  // Rule 1: a paid channel's lead share meaningfully outpaces its spend share.
  const paidChannels = channels.filter((c) => c.spend > 0);
  const totalPaidLeads = sumBy(
    channels.filter((c) => c.leads > 0),
    (c) => c.leads
  );
  const totalPaidSpend = sumBy(paidChannels, (c) => c.spend);
  if (totalPaidLeads > 0 && totalPaidSpend > 0) {
    for (const c of paidChannels) {
      const leadShare = c.leads / totalPaidLeads;
      const spendShare = c.spend / totalPaidSpend;
      if (c.leads >= 5 && leadShare - spendShare > 0.08) {
        insights.push({
          id: `lead-spend-gap-${c.channel}`,
          text: `${c.label} generated ${formatPercent(leadShare, 0)} of all leads this period while accounting for only ${formatPercent(spendShare, 0)} of total advertising spend.`,
          tone: "positive",
        });
      }
    }
  }

  // Rule 2: highest-volume programme has a materially higher CPL than the cheapest.
  if (programmes.length >= 2) {
    const withCpl = programmes.filter((p) => p.cpl !== null);
    if (withCpl.length >= 2) {
      const byVolume = [...withCpl].sort((a, b) => b.leads - a.leads)[0];
      const cheapest = [...withCpl].sort((a, b) => (a.cpl ?? Infinity) - (b.cpl ?? Infinity))[0];
      if (byVolume.programmeId !== cheapest.programmeId && byVolume.cpl && cheapest.cpl) {
        const diffPct = ((byVolume.cpl - cheapest.cpl) / cheapest.cpl) * 100;
        if (diffPct > 15) {
          insights.push({
            id: `programme-cpl-gap-${byVolume.programmeId}`,
            text: `${byVolume.name} has the highest lead volume but a ${diffPct.toFixed(0)}% higher cost per lead than ${cheapest.name} (${formatCurrency(byVolume.cpl)} vs ${formatCurrency(cheapest.cpl)}).`,
            tone: "watch",
          });
        }
      }
    }
  }

  // Rule 3: a high-traffic landing page converting well below the site average.
  const lpRates = landingPages.map((l) => l.conversionRate).filter((r): r is number => r !== null);
  const avgLpConv = average(lpRates);
  const avgSessions = average(landingPages.map((l) => l.sessions));
  if (avgLpConv !== null && avgSessions !== null) {
    for (const lp of landingPages) {
      if (lp.sessions >= avgSessions * 1.15 && lp.conversionRate !== null && lp.conversionRate < avgLpConv * 0.65) {
        const diffPct = ((avgLpConv - lp.conversionRate) / avgLpConv) * 100;
        insights.push({
          id: `landing-page-underperform-${lp.landingPageId}`,
          text: `${lp.name} receives significant traffic (${formatNumber(lp.sessions)} sessions) but converts ${diffPct.toFixed(0)}% below the site average.`,
          tone: "watch",
        });
      }
    }
  }

  // Rule 4: channel with the highest CPL also produces the highest qualified-lead rate.
  const withCplAndRate = channels.filter((c) => c.cpl !== null && c.qualifiedRate !== null && c.leads >= 5);
  if (withCplAndRate.length >= 2) {
    const highestCpl = [...withCplAndRate].sort((a, b) => (b.cpl ?? 0) - (a.cpl ?? 0))[0];
    const highestQualified = [...withCplAndRate].sort((a, b) => (b.qualifiedRate ?? 0) - (a.qualifiedRate ?? 0))[0];
    if (highestCpl.channel === highestQualified.channel) {
      insights.push({
        id: `high-cpl-high-quality-${highestCpl.channel}`,
        text: `${highestCpl.label} has the highest cost per lead (${formatCurrency(highestCpl.cpl)}) but also produces the highest share of qualified leads (${formatPercent(highestCpl.qualifiedRate)}).`,
        tone: "neutral",
      });
    }
  }

  if (insights.length === 0) {
    insights.push({ id: "insufficient", text: "Insufficient data to generate this insight.", tone: "neutral" });
  }
  return insights;
}

// ---------------------------------------------------------------------------
// Anomaly Detection
// ---------------------------------------------------------------------------
export function generateAnomalies(dataset: Dataset, f: FilterState): Anomaly[] {
  const anomalies: Anomaly[] = [];
  const cur = channelPerformance(dataset, f);
  const { from, to } = previousPeriod(f.from, f.to);
  const prevFilters: FilterState = { ...f, from, to };
  const prev = channelPerformance(dataset, prevFilters);
  const prevByChannel = new Map<string, ChannelRow>(prev.map((c) => [c.channel, c]));
  const windowDays = daysInclusive(f.from, f.to);

  for (const c of cur) {
    const p = prevByChannel.get(c.channel);
    if (!p) continue;

    if (p.cpl && c.cpl) {
      const change = ((c.cpl - p.cpl) / p.cpl) * 100;
      if (change > 20 && c.leads >= 3) {
        anomalies.push({
          id: `cpl-spike-${c.channel}`,
          title: `CPL Alert — ${c.label}`,
          severity: change > 45 ? "critical" : "serious",
          description: `${c.label} cost per lead increased ${change.toFixed(0)}% compared with the previous ${windowDays}-day period (${formatCurrency(p.cpl)} → ${formatCurrency(c.cpl)}).`,
        });
      }
    }

    if (p.conversionRate && c.conversionRate !== null) {
      const change = ((c.conversionRate - p.conversionRate) / p.conversionRate) * 100;
      if (change < -25 && p.sessions >= 100) {
        anomalies.push({
          id: `conversion-drop-${c.channel}`,
          title: `Conversion Rate Drop — ${c.label}`,
          severity: change < -45 ? "critical" : "serious",
          description: `${c.label} visitor-to-lead conversion fell ${Math.abs(change).toFixed(0)}% vs the previous ${windowDays}-day period (${formatPercent(p.conversionRate)} → ${formatPercent(c.conversionRate)}).`,
        });
      }
    }

    if (p.leads >= 5 && c.leads < p.leads * 0.6) {
      const change = ((c.leads - p.leads) / p.leads) * 100;
      anomalies.push({
        id: `lead-drop-${c.channel}`,
        title: `Lead Volume Drop — ${c.label}`,
        severity: "warning",
        description: `${c.label} lead volume fell ${Math.abs(change).toFixed(0)}% vs the previous period (${p.leads} → ${c.leads} leads).`,
      });
    }

    if (p.sessions >= 50 && c.sessions > p.sessions * 1.6) {
      const change = ((c.sessions - p.sessions) / p.sessions) * 100;
      anomalies.push({
        id: `traffic-spike-${c.channel}`,
        title: `Traffic Spike — ${c.label}`,
        severity: "warning",
        description: `${c.label} sessions rose ${change.toFixed(0)}% vs the previous period (${formatNumber(p.sessions)} → ${formatNumber(c.sessions)}) — worth confirming this wasn't a tracking duplication issue.`,
      });
    }

    if (p.spend > 20 && Math.abs(c.spend - p.spend) / p.spend > 0.5) {
      const change = ((c.spend - p.spend) / p.spend) * 100;
      anomalies.push({
        id: `spend-anomaly-${c.channel}`,
        title: `Spend Anomaly — ${c.label}`,
        severity: "warning",
        description: `${c.label} spend ${change > 0 ? "increased" : "decreased"} ${Math.abs(change).toFixed(0)}% vs the previous period (${formatCurrency(p.spend)} → ${formatCurrency(c.spend)}).`,
      });
    }
  }

  const dq = dataQualitySummary(dataset, f);
  if (dq.totalContacts > 0) {
    const missing = dq.missingUtm + dq.unknownSource + dq.missingLifecycleStage + dq.missingLandingPage;
    const rate = missing / dq.totalContacts;
    if (rate > 0.05) {
      anomalies.push({
        id: "tracking-inconsistency",
        title: "Tracking Inconsistencies Detected",
        severity: rate > 0.12 ? "serious" : "warning",
        description: `${formatPercent(rate)} of leads this period are missing UTM parameters, source, lifecycle stage, or landing page data. See the Data Quality Monitor for the full breakdown.`,
      });
    }
    if (dq.duplicates / dq.totalContacts > 0.02) {
      anomalies.push({
        id: "duplicate-leads",
        title: "Duplicate Leads Detected",
        severity: "warning",
        description: `${dq.duplicates} likely duplicate contact record(s) this period (${formatPercent(dq.duplicates / dq.totalContacts)} of all leads) — inflates lead-volume KPIs if not de-duplicated before reporting.`,
      });
    }
  }

  return anomalies.sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
}

function severityRank(s: AnomalySeverity): number {
  return s === "critical" ? 3 : s === "serious" ? 2 : 1;
}
