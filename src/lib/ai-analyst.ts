// The "AI Marketing Analyst" panel (spec section 19), implemented today as a
// deterministic rule engine over real computed metrics — not a live LLM call.
// Every sentence it returns is built from a number metrics.ts actually
// computed for the current filters; nothing is invented.
//
// Swap-in point for a real model: replace `answerQuestion` with a call to the
// Claude API, passing it the same computed rows (channelPerformance,
// campaignPerformance, programmePerformance, trendSeries) as structured
// context and instructing it to cite only those numbers. Keeping the
// computation in TypeScript rather than asking the model to do arithmetic is
// what keeps "never fabricates numbers" true in either version.

import type { Dataset } from "./types";
import type { FilterState } from "./filters";
import { resolvePreset } from "./filters";
import { channelPerformance, campaignPerformance, programmePerformance, computeKpis, sumBy } from "./metrics";
import { generateAnomalies } from "./insights";
import { formatCurrency, formatNumber, formatPercent } from "./format";

export interface PresetQuestion {
  id: string;
  question: string;
}

export const PRESET_QUESTIONS: PresetQuestion[] = [
  { id: "cpl_increase", question: "Why did CPL increase this month?" },
  { id: "increase_spend", question: "Which channel should we increase spend on?" },
  { id: "best_programme_efficiency", question: "Which programme has the best marketing efficiency?" },
  { id: "what_changed", question: "What changed compared with last month?" },
  { id: "campaigns_to_investigate", question: "Which campaigns should we investigate?" },
];

export function answerQuestion(dataset: Dataset, filters: FilterState, questionId: string): string {
  switch (questionId) {
    case "cpl_increase":
      return answerCplIncrease(dataset, filters);
    case "increase_spend":
      return answerIncreaseSpend(dataset, filters);
    case "best_programme_efficiency":
      return answerBestProgrammeEfficiency(dataset, filters);
    case "what_changed":
      return answerWhatChanged(dataset);
    case "campaigns_to_investigate":
      return answerCampaignsToInvestigate(dataset, filters);
    default:
      return "I don't have a rule for that question yet.";
  }
}

function answerCplIncrease(dataset: Dataset, filters: FilterState): string {
  const kpis = computeKpis(dataset, filters);
  if (kpis.cpl.current === null || kpis.cpl.previous === null) {
    return "Insufficient data to generate this insight — there's no comparable prior period for the current filter selection.";
  }
  if (kpis.cpl.delta === null || kpis.cpl.delta <= 5) {
    return `Blended cost per lead is ${formatCurrency(kpis.cpl.current)} this period, ${kpis.cpl.delta !== null ? `${kpis.cpl.delta >= 0 ? "up" : "down"} ${Math.abs(kpis.cpl.delta).toFixed(1)}%` : "roughly flat"} vs the previous period — not a meaningful increase.`;
  }
  const anomalies = generateAnomalies(dataset, filters).filter((a) => a.id.startsWith("cpl-spike-"));
  const lines = [
    `Blended cost per lead rose ${kpis.cpl.delta.toFixed(1)}% to ${formatCurrency(kpis.cpl.current)} (from ${formatCurrency(kpis.cpl.previous)}).`,
  ];
  if (anomalies.length) {
    lines.push(
      "The channel-level cause: " +
        anomalies.map((a) => a.description).join(" ")
    );
  } else {
    lines.push("No single channel crossed the anomaly threshold — the increase is spread across several channels rather than one root cause.");
  }
  return lines.join(" ");
}

function answerIncreaseSpend(dataset: Dataset, filters: FilterState): string {
  const channels = channelPerformance(dataset, filters).filter((c) => c.spend > 0 && c.leads >= 5 && c.cpl !== null);
  if (channels.length === 0) {
    return "Insufficient data to generate this insight — no paid channel has enough leads this period for a reliable recommendation.";
  }
  const best = [...channels].sort((a, b) => (a.cpl ?? Infinity) - (b.cpl ?? Infinity))[0];
  const worst = [...channels].sort((a, b) => (b.cpl ?? 0) - (a.cpl ?? 0))[0];
  let text = `${best.label} has the lowest cost per lead among paid channels this period at ${formatCurrency(best.cpl)} (${best.leads} leads from ${formatCurrency(best.spend)} spend), with a ${formatPercent(best.qualifiedRate)} qualified-lead rate.`;
  if (worst.channel !== best.channel) {
    text += ` By contrast, ${worst.label} is running at ${formatCurrency(worst.cpl)} per lead — reallocating budget from ${worst.label} toward ${best.label} is the most defensible move on this period's numbers alone.`;
  }
  return text;
}

function answerBestProgrammeEfficiency(dataset: Dataset, filters: FilterState): string {
  const programmes = programmePerformance(dataset, filters).filter((p) => p.leads >= 3 && p.costPerQualifiedLead !== null);
  if (programmes.length === 0) {
    return "Insufficient data to generate this insight — no programme has enough qualified leads this period to compare cost efficiency.";
  }
  const best = [...programmes].sort((a, b) => (a.costPerQualifiedLead ?? Infinity) - (b.costPerQualifiedLead ?? Infinity))[0];
  return `${best.name} is the most efficient programme this period at ${formatCurrency(best.costPerQualifiedLead)} per qualified lead (${best.qualifiedLeads} qualified leads from ${formatCurrency(best.spend)} spend, ${formatPercent(best.conversionRate)} visitor-to-lead conversion).`;
}

function answerWhatChanged(dataset: Dataset): string {
  const today = dataset.rangeEnd;
  const thisMonth = resolvePreset("this_month", today);
  const lastMonth = resolvePreset("last_month", today);
  const base: FilterState = {
    preset: "custom",
    from: thisMonth.from,
    to: thisMonth.to,
    comparePrevPeriod: false,
    channels: [],
    campaignIds: [],
    programmeIds: [],
    leadSources: [],
    landingPageIds: [],
    devices: [],
    countries: [],
    lifecycleStages: [],
  };
  const kpisThisMonth = computeKpis(dataset, base);
  const lastMonthFilters: FilterState = { ...base, from: lastMonth.from, to: lastMonth.to };
  const kpisLastMonth = computeKpis(dataset, lastMonthFilters);

  if (kpisThisMonth.spend.current === null || kpisLastMonth.spend.current === null) {
    return "Insufficient data to generate this insight.";
  }

  const spendDelta = kpisLastMonth.spend.current ? ((kpisThisMonth.spend.current - kpisLastMonth.spend.current) / kpisLastMonth.spend.current) * 100 : null;
  const leadsDelta = kpisLastMonth.leads.current ? ((kpisThisMonth.leads.current! - kpisLastMonth.leads.current) / kpisLastMonth.leads.current) * 100 : null;
  const cplDelta =
    kpisLastMonth.cpl.current && kpisThisMonth.cpl.current ? ((kpisThisMonth.cpl.current - kpisLastMonth.cpl.current) / kpisLastMonth.cpl.current) * 100 : null;

  const parts = [
    `This month (${thisMonth.from} to ${thisMonth.to}) vs last month (${lastMonth.from} to ${lastMonth.to}):`,
    `spend ${formatCurrency(kpisThisMonth.spend.current)}${spendDelta !== null ? ` (${spendDelta >= 0 ? "+" : ""}${spendDelta.toFixed(1)}%)` : ""},`,
    `leads ${formatNumber(kpisThisMonth.leads.current)}${leadsDelta !== null ? ` (${leadsDelta >= 0 ? "+" : ""}${leadsDelta.toFixed(1)}%)` : ""},`,
    `CPL ${formatCurrency(kpisThisMonth.cpl.current)}${cplDelta !== null ? ` (${cplDelta >= 0 ? "+" : ""}${cplDelta.toFixed(1)}%)` : ""}.`,
  ];
  return parts.join(" ");
}

function answerCampaignsToInvestigate(dataset: Dataset, filters: FilterState): string {
  const campaigns = campaignPerformance(dataset, filters).filter((c) => c.spend > 50);
  if (campaigns.length === 0) {
    return "Insufficient data to generate this insight — no campaign has meaningful spend this period.";
  }
  const avgCpl = (() => {
    const withCpl = campaigns.filter((c) => c.cpl !== null);
    return withCpl.length ? sumBy(withCpl, (c) => c.cpl!) / withCpl.length : null;
  })();
  const flagged = campaigns.filter((c) => c.cpl !== null && avgCpl !== null && c.cpl > avgCpl * 1.5).sort((a, b) => (b.cpl ?? 0) - (a.cpl ?? 0));
  const zeroLead = campaigns.filter((c) => c.leads === 0);

  if (flagged.length === 0 && zeroLead.length === 0) {
    return "No campaign stands out as underperforming this period — CPL is broadly consistent across active campaigns.";
  }
  const lines: string[] = [];
  if (flagged.length) {
    lines.push(
      `${flagged.map((c) => `${c.name} (${formatCurrency(c.cpl)}/lead, ${formatPercent(c.conversionRate)} conversion)`).join("; ")} — running at 1.5x+ the average campaign CPL of ${formatCurrency(avgCpl)}.`
    );
  }
  if (zeroLead.length) {
    lines.push(`${zeroLead.map((c) => `${c.name} (${formatCurrency(c.spend)} spent, 0 leads)`).join("; ")} — spend with no leads to show for it this period.`);
  }
  return lines.join(" ");
}
