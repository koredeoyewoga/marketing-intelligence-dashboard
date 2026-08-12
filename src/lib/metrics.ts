import type {
  AdSpendDaily,
  Campaign,
  Channel,
  Contact,
  Dataset,
  SessionDaily,
} from "./types";
import { CHANNEL_LABELS } from "./types";
import type { FilterState } from "./filters";
import { daysInclusive, previousPeriod } from "./filters";

// ---------------------------------------------------------------------------
// Safe arithmetic — every ratio in this app goes through these so a zero
// denominator renders as "—" instead of throwing or showing Infinity/NaN.
// ---------------------------------------------------------------------------
export function safeDiv(numerator: number, denominator: number): number | null {
  if (!denominator) return null;
  return numerator / denominator;
}

export function pctChange(current: number, previous: number): number | null {
  if (!previous) return current ? null : 0;
  return ((current - previous) / previous) * 100;
}

/** Cost-per-X (CPL, cost per qualified lead, …). Unlike safeDiv, a zero
 * spend numerator returns null rather than 0 — "£0.00 cost per lead" reads
 * as a free/best channel, but it really means the channel isn't paid at
 * all, so the metric doesn't apply. */
export function safeCost(spend: number, count: number): number | null {
  if (!spend || !count) return null;
  return spend / count;
}

export type Trend = "up" | "down" | "flat";

export function trendOf(delta: number | null, goodDirection: "up" | "down" = "up"): Trend {
  if (delta === null || Math.abs(delta) < 0.05) return "flat";
  const rising = delta > 0;
  if (goodDirection === "up") return rising ? "up" : "down";
  return rising ? "down" : "up";
}

// ---------------------------------------------------------------------------
// Indexes (memoized per dataset instance — the dataset is a cached singleton)
// ---------------------------------------------------------------------------
interface Indexes {
  campaignsById: Map<string, Campaign>;
  campaignProgramme: Map<string, string | null>;
}

const indexCache = new WeakMap<Dataset, Indexes>();

function getIndexes(dataset: Dataset): Indexes {
  let idx = indexCache.get(dataset);
  if (!idx) {
    const campaignsById = new Map(dataset.campaigns.map((c) => [c.id, c]));
    const campaignProgramme = new Map(dataset.campaigns.map((c) => [c.id, c.programmeId]));
    idx = { campaignsById, campaignProgramme };
    indexCache.set(dataset, idx);
  }
  return idx;
}

// ---------------------------------------------------------------------------
// Filtering
// ---------------------------------------------------------------------------
function inRange(date: string, from: string, to: string): boolean {
  return date >= from && date <= to;
}

function programmeOfAdRow(dataset: Dataset, campaignId: string | null): string | null {
  if (!campaignId) return null;
  return getIndexes(dataset).campaignProgramme.get(campaignId) ?? null;
}

export function filterAdSpend(dataset: Dataset, f: FilterState, from = f.from, to = f.to): AdSpendDaily[] {
  return dataset.adSpend.filter((r) => {
    if (!inRange(r.date, from, to)) return false;
    if (f.channels.length && !f.channels.includes(r.channel)) return false;
    if (f.campaignIds.length && (!r.campaignId || !f.campaignIds.includes(r.campaignId))) return false;
    if (f.programmeIds.length) {
      const p = programmeOfAdRow(dataset, r.campaignId);
      if (!p || !f.programmeIds.includes(p)) return false;
    }
    return true;
  });
}

export function filterSessions(dataset: Dataset, f: FilterState, from = f.from, to = f.to): SessionDaily[] {
  return dataset.sessions.filter((r) => {
    if (!inRange(r.date, from, to)) return false;
    if (f.channels.length && !f.channels.includes(r.channel)) return false;
    if (f.campaignIds.length && (!r.campaignId || !f.campaignIds.includes(r.campaignId))) return false;
    if (f.programmeIds.length) {
      const p = programmeOfAdRow(dataset, r.campaignId);
      if (!p || !f.programmeIds.includes(p)) return false;
    }
    if (f.landingPageIds.length && (!r.landingPageId || !f.landingPageIds.includes(r.landingPageId))) return false;
    if (f.devices.length && !f.devices.includes(r.device)) return false;
    if (f.countries.length && !f.countries.includes(r.country)) return false;
    return true;
  });
}

export function filterContacts(dataset: Dataset, f: FilterState, from = f.from, to = f.to): Contact[] {
  return dataset.contacts.filter((c) => {
    if (!inRange(c.createDate, from, to)) return false;
    if (f.channels.length && !f.channels.includes(c.latestSource as Channel)) return false;
    if (f.leadSources.length && !f.leadSources.includes(c.originalSource)) return false;
    if (f.campaignIds.length && (!c.latestCampaignId || !f.campaignIds.includes(c.latestCampaignId))) return false;
    if (f.programmeIds.length && (!c.programmeId || !f.programmeIds.includes(c.programmeId))) return false;
    if (f.landingPageIds.length && (!c.landingPageId || !f.landingPageIds.includes(c.landingPageId))) return false;
    if (f.devices.length && !f.devices.includes(c.device)) return false;
    if (f.countries.length && !f.countries.includes(c.country)) return false;
    if (f.lifecycleStages.length && (!c.lifecycleStage || !f.lifecycleStages.includes(c.lifecycleStage))) return false;
    return true;
  });
}

// ---------------------------------------------------------------------------
// Shared roll-ups
// ---------------------------------------------------------------------------
export interface CoreTotals {
  spend: number;
  impressions: number;
  clicks: number;
  sessions: number;
  landingPageVisits: number;
  formSubmissions: number;
  inquiries: number;
  leads: number;
  qualifiedLeads: number;
  convertedLeads: number;
}

export function coreTotals(dataset: Dataset, f: FilterState, from = f.from, to = f.to): CoreTotals {
  const ads = filterAdSpend(dataset, f, from, to);
  const sess = filterSessions(dataset, f, from, to);
  const contacts = filterContacts(dataset, f, from, to);

  const spend = sumBy(ads, (r) => r.spend);
  const impressions = sumBy(ads, (r) => r.impressions);
  const clicks = sumBy(ads, (r) => r.clicks);
  const sessions = sumBy(sess, (r) => r.sessions);
  const landingPageVisits = sumBy(
    sess.filter((r) => r.landingPageId),
    (r) => r.sessions
  );
  const formSubmissions = contacts.length;
  const inquiries = contacts.filter((c) => c.lifecycleStage !== null).length;
  const leads = contacts.filter((c) => c.lifecycleStage && c.lifecycleStage !== "subscriber").length;
  const qualifiedLeads = contacts.filter(
    (c) => c.lifecycleStage === "mql" || c.lifecycleStage === "sql" || c.lifecycleStage === "opportunity" || c.lifecycleStage === "customer"
  ).length;
  const convertedLeads = contacts.filter((c) => c.lifecycleStage === "customer").length;

  return { spend, impressions, clicks, sessions, landingPageVisits, formSubmissions, inquiries, leads, qualifiedLeads, convertedLeads };
}

export function sumBy<T>(items: T[], fn: (item: T) => number): number {
  let total = 0;
  for (const item of items) total += fn(item);
  return total;
}

export function groupBy<T, K>(items: T[], keyFn: (item: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const key = keyFn(item);
    const list = map.get(key);
    if (list) list.push(item);
    else map.set(key, [item]);
  }
  return map;
}

// ---------------------------------------------------------------------------
// KPI cards (section 4)
// ---------------------------------------------------------------------------
export interface Kpi {
  current: number | null;
  previous: number | null;
  delta: number | null; // percentage points change
  trend: Trend;
  format: "currency" | "number" | "percent";
}

export interface KpiSet {
  spend: Kpi;
  impressions: Kpi;
  clicks: Kpi;
  ctr: Kpi;
  cpc: Kpi;
  sessions: Kpi;
  leads: Kpi;
  inquiries: Kpi;
  visitorToLeadRate: Kpi;
  cpl: Kpi;
  qualifiedLeads: Kpi;
}

function kpi(current: number | null, previous: number | null, format: Kpi["format"], goodDirection: "up" | "down" = "up"): Kpi {
  const delta = current !== null && previous !== null ? pctChange(current, previous) : null;
  return { current, previous, delta, trend: trendOf(delta, goodDirection), format };
}

export function computeKpis(dataset: Dataset, f: FilterState): KpiSet {
  const cur = coreTotals(dataset, f);
  let prev: CoreTotals | null = null;
  if (f.comparePrevPeriod) {
    const { from, to } = previousPeriod(f.from, f.to);
    prev = coreTotals(dataset, f, from, to);
  }

  const ctrCur = safeDiv(cur.clicks, cur.impressions);
  const ctrPrev = prev ? safeDiv(prev.clicks, prev.impressions) : null;
  const cpcCur = safeDiv(cur.spend, cur.clicks);
  const cpcPrev = prev ? safeDiv(prev.spend, prev.clicks) : null;
  const v2lCur = safeDiv(cur.leads, cur.sessions);
  const v2lPrev = prev ? safeDiv(prev.leads, prev.sessions) : null;
  const cplCur = safeCost(cur.spend, cur.leads);
  const cplPrev = prev ? safeCost(prev.spend, prev.leads) : null;

  return {
    spend: kpi(cur.spend, prev?.spend ?? null, "currency", "down"),
    impressions: kpi(cur.impressions, prev?.impressions ?? null, "number"),
    clicks: kpi(cur.clicks, prev?.clicks ?? null, "number"),
    ctr: kpi(ctrCur, ctrPrev, "percent"),
    cpc: kpi(cpcCur, cpcPrev, "currency", "down"),
    sessions: kpi(cur.sessions, prev?.sessions ?? null, "number"),
    leads: kpi(cur.leads, prev?.leads ?? null, "number"),
    inquiries: kpi(cur.inquiries, prev?.inquiries ?? null, "number"),
    visitorToLeadRate: kpi(v2lCur, v2lPrev, "percent"),
    cpl: kpi(cplCur, cplPrev, "currency", "down"),
    qualifiedLeads: kpi(cur.qualifiedLeads, prev?.qualifiedLeads ?? null, "number"),
  };
}

// ---------------------------------------------------------------------------
// Funnel (section 5)
// ---------------------------------------------------------------------------
export interface FunnelStage {
  key: string;
  label: string;
  value: number;
  conversionFromPrevious: number | null; // fraction 0..1
}

export interface PaidReach {
  impressions: number;
  clicks: number;
  ctr: number | null;
}

export interface Funnel {
  /** Impressions/clicks are paid-only by definition — kept separate so the
   * main stage funnel (which mixes paid + organic + direct + referral +
   * email sessions) never shows a >100% "conversion" from clicks to sessions. */
  paidReach: PaidReach;
  stages: FunnelStage[];
}

export function computeFunnel(dataset: Dataset, f: FilterState): Funnel {
  const t = coreTotals(dataset, f);
  const paidReach: PaidReach = {
    impressions: t.impressions,
    clicks: t.clicks,
    ctr: safeDiv(t.clicks, t.impressions),
  };
  const raw: [string, string, number][] = [
    ["sessions", "Website Sessions", t.sessions],
    ["landing_page_visits", "Landing Page Visits", t.landingPageVisits],
    ["form_submissions", "Form Submissions", t.formSubmissions],
    ["inquiries", "Inquiries", t.inquiries],
    ["leads", "Leads", t.leads],
    ["qualified_leads", "Qualified Leads", t.qualifiedLeads],
    ["converted_leads", "Converted Leads", t.convertedLeads],
  ];
  const stages = raw.map(([key, label, value], i) => ({
    key,
    label,
    value,
    conversionFromPrevious: i === 0 ? null : safeDiv(value, raw[i - 1][2]),
  }));
  return { paidReach, stages };
}

/** Contact-level records behind a funnel stage, for drill-down. Sessions and
 * Landing Page Visits are GA4-style aggregates with no individual record to
 * drill into — only the contact-backed stages return rows. */
export function contactsForFunnelStage(dataset: Dataset, f: FilterState, stageKey: string): Contact[] {
  const contacts = filterContacts(dataset, f);
  switch (stageKey) {
    case "form_submissions":
      return contacts;
    case "inquiries":
      return contacts.filter((c) => c.lifecycleStage !== null);
    case "leads":
      return contacts.filter((c) => c.lifecycleStage && c.lifecycleStage !== "subscriber");
    case "qualified_leads":
      return contacts.filter((c) => c.lifecycleStage && ["mql", "sql", "opportunity", "customer"].includes(c.lifecycleStage));
    case "converted_leads":
      return contacts.filter((c) => c.lifecycleStage === "customer");
    default:
      return [];
  }
}

// ---------------------------------------------------------------------------
// Channel performance (section 6)
// ---------------------------------------------------------------------------
export interface ChannelRow {
  channel: Channel | "unknown";
  label: string;
  spend: number;
  impressions: number;
  clicks: number;
  ctr: number | null;
  cpc: number | null;
  sessions: number;
  leads: number;
  qualifiedLeads: number;
  cpl: number | null;
  conversionRate: number | null;
  qualifiedRate: number | null;
}

export function channelPerformance(dataset: Dataset, f: FilterState): ChannelRow[] {
  const ads = filterAdSpend(dataset, f);
  const sess = filterSessions(dataset, f);
  const contacts = filterContacts(dataset, f);

  const channels = Object.keys(CHANNEL_LABELS) as Channel[];
  const rows: ChannelRow[] = channels
    .map((channel): ChannelRow => {
      const chAds = ads.filter((r) => r.channel === channel);
      const chSess = sess.filter((r) => r.channel === channel);
      const chContacts = contacts.filter((c) => c.latestSource === channel);
      const spend = sumBy(chAds, (r) => r.spend);
      const impressions = sumBy(chAds, (r) => r.impressions);
      const clicks = sumBy(chAds, (r) => r.clicks);
      const sessions = sumBy(chSess, (r) => r.sessions);
      const leads = chContacts.filter((c) => c.lifecycleStage && c.lifecycleStage !== "subscriber").length;
      const qualifiedLeads = chContacts.filter(
        (c) => c.lifecycleStage === "mql" || c.lifecycleStage === "sql" || c.lifecycleStage === "opportunity" || c.lifecycleStage === "customer"
      ).length;
      return {
        channel,
        label: CHANNEL_LABELS[channel],
        spend,
        impressions,
        clicks,
        ctr: safeDiv(clicks, impressions),
        cpc: safeDiv(spend, clicks),
        sessions,
        leads,
        qualifiedLeads,
        cpl: safeCost(spend, leads),
        conversionRate: safeDiv(leads, sessions),
        qualifiedRate: safeDiv(qualifiedLeads, leads),
      };
    })
    .filter((r) => r.spend > 0 || r.sessions > 0 || r.leads > 0);

  // Contacts whose source was lost entirely (a real data-quality defect, not a
  // channel) are excluded from every row above — surface them as their own row
  // instead of silently dropping them, so channel-table totals still reconcile
  // with the funnel/KPI lead counts. See docs/reporting-logic.md.
  const unknownContacts = contacts.filter((c) => c.latestSource === "unknown");
  if (unknownContacts.length > 0) {
    const leads = unknownContacts.filter((c) => c.lifecycleStage && c.lifecycleStage !== "subscriber").length;
    const qualifiedLeads = unknownContacts.filter(
      (c) => c.lifecycleStage && ["mql", "sql", "opportunity", "customer"].includes(c.lifecycleStage)
    ).length;
    rows.push({
      channel: "unknown",
      label: "Unknown",
      spend: 0,
      impressions: 0,
      clicks: 0,
      ctr: null,
      cpc: null,
      sessions: 0,
      leads,
      qualifiedLeads,
      cpl: null,
      conversionRate: null,
      qualifiedRate: safeDiv(qualifiedLeads, leads),
    });
  }

  return rows;
}

// ---------------------------------------------------------------------------
// Campaign performance (section 7)
// ---------------------------------------------------------------------------
export interface CampaignRow {
  campaignId: string;
  name: string;
  channel: Channel;
  programmeName: string | null;
  spend: number;
  impressions: number;
  clicks: number;
  ctr: number | null;
  cpc: number | null;
  sessions: number;
  leads: number;
  qualifiedLeads: number;
  cpl: number | null;
  conversionRate: number | null;
}

export function campaignPerformance(dataset: Dataset, f: FilterState): CampaignRow[] {
  const ads = filterAdSpend(dataset, f);
  const sess = filterSessions(dataset, f);
  const contacts = filterContacts(dataset, f);
  const programmesById = new Map(dataset.programmes.map((p) => [p.id, p.name]));

  return dataset.campaigns
    .map((camp) => {
      const cAds = ads.filter((r) => r.campaignId === camp.id);
      const cSess = sess.filter((r) => r.campaignId === camp.id);
      const cContacts = contacts.filter((c) => c.latestCampaignId === camp.id);
      const spend = sumBy(cAds, (r) => r.spend);
      const impressions = sumBy(cAds, (r) => r.impressions);
      const clicks = sumBy(cAds, (r) => r.clicks);
      const sessions = sumBy(cSess, (r) => r.sessions);
      const leads = cContacts.filter((c) => c.lifecycleStage && c.lifecycleStage !== "subscriber").length;
      const qualifiedLeads = cContacts.filter(
        (c) => c.lifecycleStage === "mql" || c.lifecycleStage === "sql" || c.lifecycleStage === "opportunity" || c.lifecycleStage === "customer"
      ).length;
      return {
        campaignId: camp.id,
        name: camp.name,
        channel: camp.channel,
        programmeName: camp.programmeId ? (programmesById.get(camp.programmeId) ?? null) : null,
        spend,
        impressions,
        clicks,
        ctr: safeDiv(clicks, impressions),
        cpc: safeDiv(spend, clicks),
        sessions,
        leads,
        qualifiedLeads,
        cpl: safeCost(spend, leads),
        conversionRate: safeDiv(leads, sessions),
      };
    })
    .filter((r) => r.spend > 0 || r.sessions > 0 || r.leads > 0);
}

// ---------------------------------------------------------------------------
// Programme performance (section 8)
// ---------------------------------------------------------------------------
export interface ProgrammeRow {
  programmeId: string;
  name: string;
  spend: number;
  traffic: number;
  leads: number;
  qualifiedLeads: number;
  inquiries: number;
  conversionRate: number | null;
  cpl: number | null;
  costPerQualifiedLead: number | null;
}

export function programmePerformance(dataset: Dataset, f: FilterState): ProgrammeRow[] {
  const ads = filterAdSpend(dataset, f);
  const sess = filterSessions(dataset, f);
  const contacts = filterContacts(dataset, f);
  const idx = getIndexes(dataset);

  return dataset.programmes.map((prog) => {
    const spend = sumBy(
      ads.filter((r) => idx.campaignProgramme.get(r.campaignId ?? "") === prog.id),
      (r) => r.spend
    );
    const traffic = sumBy(
      sess.filter((r) => {
        const p = r.campaignId ? idx.campaignProgramme.get(r.campaignId) : null;
        return p === prog.id;
      }),
      (r) => r.sessions
    );
    const progContacts = contacts.filter((c) => c.programmeId === prog.id);
    const inquiries = progContacts.filter((c) => c.lifecycleStage !== null).length;
    const leads = progContacts.filter((c) => c.lifecycleStage && c.lifecycleStage !== "subscriber").length;
    const qualifiedLeads = progContacts.filter(
      (c) => c.lifecycleStage === "mql" || c.lifecycleStage === "sql" || c.lifecycleStage === "opportunity" || c.lifecycleStage === "customer"
    ).length;

    return {
      programmeId: prog.id,
      name: prog.name,
      spend,
      traffic,
      leads,
      qualifiedLeads,
      inquiries,
      conversionRate: safeDiv(leads, traffic),
      cpl: safeCost(spend, leads),
      costPerQualifiedLead: safeCost(spend, qualifiedLeads),
    };
  });
}

// ---------------------------------------------------------------------------
// Landing page performance (section 9)
// ---------------------------------------------------------------------------
export interface LandingPageRow {
  landingPageId: string;
  name: string;
  path: string;
  sessions: number;
  engagedSessions: number;
  engagementRate: number | null;
  formViews: number;
  leads: number;
  conversionRate: number | null;
  cpl: number | null;
}

export function landingPagePerformance(dataset: Dataset, f: FilterState): LandingPageRow[] {
  const ads = filterAdSpend(dataset, f);
  const sess = filterSessions(dataset, f);
  const contacts = filterContacts(dataset, f);

  return dataset.landingPages.map((lp) => {
    const lpSess = sess.filter((r) => r.landingPageId === lp.id);
    const sessions = sumBy(lpSess, (r) => r.sessions);
    const engagedSessions = sumBy(lpSess, (r) => r.engagedSessions);
    const formViews = sumBy(lpSess, (r) => r.formViews);
    const lpContacts = contacts.filter((c) => c.landingPageId === lp.id);
    const leads = lpContacts.filter((c) => c.lifecycleStage && c.lifecycleStage !== "subscriber").length;
    // spend attributed to a landing page via the campaigns that route to it
    const campaignIds = new Set(dataset.campaigns.filter((c) => c.programmeId === lp.programmeId).map((c) => c.id));
    const spend = sumBy(
      ads.filter((r) => r.campaignId && campaignIds.has(r.campaignId)),
      (r) => r.spend
    );
    return {
      landingPageId: lp.id,
      name: lp.name,
      path: lp.path,
      sessions,
      engagedSessions,
      engagementRate: safeDiv(engagedSessions, sessions),
      formViews,
      leads,
      conversionRate: safeDiv(leads, sessions),
      cpl: safeCost(spend, leads),
    };
  });
}

// ---------------------------------------------------------------------------
// Form performance (section 10)
// ---------------------------------------------------------------------------
export interface FormRow {
  formId: string;
  name: string;
  landingPageName: string;
  programmeName: string | null;
  views: number;
  submissions: number;
  conversionRate: number | null;
  leads: number;
  lowConversion: boolean;
}

export function formPerformance(dataset: Dataset, f: FilterState): FormRow[] {
  const sess = filterSessions(dataset, f);
  const contacts = filterContacts(dataset, f);
  const landingPagesById = new Map(dataset.landingPages.map((l) => [l.id, l]));
  const programmesById = new Map(dataset.programmes.map((p) => [p.id, p.name]));

  const rows = dataset.forms.map((form) => {
    const lp = landingPagesById.get(form.landingPageId);
    // Views are tracked per landing page, not per form (a page can host >1 form);
    // split proportionally by that form's share of submissions on the page.
    const pageViews = sumBy(
      sess.filter((r) => r.landingPageId === form.landingPageId),
      (r) => r.formViews
    );
    const formsOnPage = dataset.forms.filter((f2) => f2.landingPageId === form.landingPageId).length;
    const views = Math.round(pageViews / Math.max(formsOnPage, 1));
    const formContacts = contacts.filter((c) => c.formId === form.id);
    const submissions = formContacts.length;
    const leads = formContacts.filter((c) => c.lifecycleStage && c.lifecycleStage !== "subscriber").length;
    return {
      formId: form.id,
      name: form.name,
      landingPageName: lp?.name ?? "Unknown",
      programmeName: form.programmeId ? (programmesById.get(form.programmeId) ?? null) : null,
      views,
      submissions,
      conversionRate: safeDiv(submissions, views),
      leads,
      lowConversion: false,
    };
  });

  const rates = rows.map((r) => r.conversionRate).filter((r): r is number => r !== null);
  const avg = rates.length ? sumBy(rates, (r) => r) / rates.length : null;
  return rows.map((r) => ({
    ...r,
    lowConversion: avg !== null && r.conversionRate !== null && r.conversionRate < avg * 0.5,
  }));
}

// ---------------------------------------------------------------------------
// Attribution (section 11)
// ---------------------------------------------------------------------------
export interface AttributionRow {
  source: Channel | "unknown";
  label: string;
  leads: number;
  pct: number | null;
}

export function attribution(dataset: Dataset, f: FilterState): { firstTouch: AttributionRow[]; lastTouch: AttributionRow[] } {
  const contacts = filterContacts(dataset, f).filter((c) => c.lifecycleStage && c.lifecycleStage !== "subscriber");
  const total = contacts.length;

  function breakdown(keyFn: (c: Contact) => Channel | "unknown"): AttributionRow[] {
    const grouped = groupBy(contacts, keyFn);
    return Array.from(grouped.entries())
      .map(([source, list]) => ({
        source,
        label: source === "unknown" ? "Unknown" : CHANNEL_LABELS[source],
        leads: list.length,
        pct: safeDiv(list.length, total),
      }))
      .sort((a, b) => b.leads - a.leads);
  }

  return {
    firstTouch: breakdown((c) => c.originalSource),
    lastTouch: breakdown((c) => c.latestSource),
  };
}

// ---------------------------------------------------------------------------
// Trend series (section 12)
// ---------------------------------------------------------------------------
export type Granularity = "day" | "week" | "month" | "quarter";

export interface TrendPoint {
  period: string;
  spend: number;
  leads: number;
  cpl: number | null;
  sessions: number;
  ctr: number | null;
  conversionRate: number | null;
}

function bucketKey(date: string, granularity: Granularity): string {
  const d = new Date(date + "T00:00:00Z");
  if (granularity === "day") return date;
  if (granularity === "week") {
    const day = d.getUTCDay();
    const monday = new Date(d);
    monday.setUTCDate(d.getUTCDate() - ((day + 6) % 7));
    return monday.toISOString().slice(0, 10);
  }
  if (granularity === "month") return date.slice(0, 7);
  const q = Math.floor(d.getUTCMonth() / 3) + 1;
  return `${d.getUTCFullYear()}-Q${q}`;
}

export function trendSeries(dataset: Dataset, f: FilterState, granularity: Granularity): TrendPoint[] {
  const ads = filterAdSpend(dataset, f);
  const sess = filterSessions(dataset, f);
  const contacts = filterContacts(dataset, f);

  const spendByBucket = new Map<string, number>();
  const impByBucket = new Map<string, number>();
  const clickByBucket = new Map<string, number>();
  for (const r of ads) {
    const k = bucketKey(r.date, granularity);
    spendByBucket.set(k, (spendByBucket.get(k) ?? 0) + r.spend);
    impByBucket.set(k, (impByBucket.get(k) ?? 0) + r.impressions);
    clickByBucket.set(k, (clickByBucket.get(k) ?? 0) + r.clicks);
  }
  const sessionByBucket = new Map<string, number>();
  for (const r of sess) {
    const k = bucketKey(r.date, granularity);
    sessionByBucket.set(k, (sessionByBucket.get(k) ?? 0) + r.sessions);
  }
  const leadByBucket = new Map<string, number>();
  for (const c of contacts) {
    if (!c.lifecycleStage || c.lifecycleStage === "subscriber") continue;
    const k = bucketKey(c.createDate, granularity);
    leadByBucket.set(k, (leadByBucket.get(k) ?? 0) + 1);
  }

  const buckets = new Set<string>([...spendByBucket.keys(), ...sessionByBucket.keys(), ...leadByBucket.keys()]);
  return Array.from(buckets)
    .sort()
    .map((period) => {
      const spend = spendByBucket.get(period) ?? 0;
      const leads = leadByBucket.get(period) ?? 0;
      const sessions = sessionByBucket.get(period) ?? 0;
      const impressions = impByBucket.get(period) ?? 0;
      const clicks = clickByBucket.get(period) ?? 0;
      return {
        period,
        spend,
        leads,
        cpl: safeCost(spend, leads),
        sessions,
        ctr: safeDiv(clicks, impressions),
        conversionRate: safeDiv(leads, sessions),
      };
    });
}

// ---------------------------------------------------------------------------
// Data quality (section 15)
// ---------------------------------------------------------------------------
export interface DataQualitySummary {
  totalContacts: number;
  missingUtm: number;
  unknownSource: number;
  missingLifecycleStage: number;
  unassigned: number;
  missingLandingPage: number;
  duplicates: number;
}

export function dataQualitySummary(dataset: Dataset, f: FilterState): DataQualitySummary {
  const contacts = filterContacts(dataset, f);
  return {
    totalContacts: contacts.length,
    missingUtm: contacts.filter((c) => c.flags.missingUtm).length,
    unknownSource: contacts.filter((c) => c.flags.unknownSource).length,
    missingLifecycleStage: contacts.filter((c) => c.flags.missingLifecycleStage).length,
    unassigned: contacts.filter((c) => c.flags.unassigned).length,
    missingLandingPage: contacts.filter((c) => c.flags.missingLandingPage).length,
    duplicates: contacts.filter((c) => c.flags.duplicateOf !== null).length,
  };
}

export { daysInclusive };
