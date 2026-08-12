import type {
  AdSpendDaily,
  Campaign,
  Channel,
  Contact,
  Dataset,
  Deal,
  LifecycleStage,
  SessionDaily,
} from "../types";
import { PAID_CHANNELS } from "../types";
import {
  CAMPAIGNS,
  COUNTRIES,
  FORMS,
  LANDING_PAGES,
  PROGRAMMES,
  landingPageForProgramme,
} from "./constants";
import { Rng } from "./rng";

const SEED = 20260812;
const HISTORY_DAYS = 456; // ~15 months, enough for month/quarter/year comparisons
const ANOMALY_WINDOW_DAYS = 21; // deliberately injected Meta CPL spike, for real detection

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return isoDate(d);
}

function daysBetween(start: string, end: string): string[] {
  const out: string[] = [];
  let cur = start;
  while (cur <= end) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}

function dayOfWeek(iso: string): number {
  return new Date(iso + "T00:00:00Z").getUTCDay(); // 0 = Sunday
}

function weekdaySeasonality(iso: string): number {
  const dow = dayOfWeek(iso);
  return dow === 0 || dow === 6 ? 0.62 : 1.14;
}

function trendFactor(iso: string, start: string, end: string): number {
  const total = daysBetween(start, end).length;
  const idx = daysBetween(start, iso).length;
  // slow ~30% budget growth across the period
  return 0.85 + (idx / total) * 0.3;
}

function isAnomalyWindow(iso: string, rangeEnd: string): boolean {
  return daysBetween(iso, rangeEnd).length <= ANOMALY_WINDOW_DAYS;
}

// Per-channel paid economics (base CPC in GBP, base CTR).
const CHANNEL_ECON: Record<string, { cpc: number; ctr: number; dailyBudget: number }> = {
  camp_ga_mba: { cpc: 2.1, ctr: 0.042, dailyBudget: 220 },
  camp_ga_ba: { cpc: 1.9, ctr: 0.039, dailyBudget: 160 },
  camp_ga_ds: { cpc: 2.3, ctr: 0.036, dailyBudget: 140 },
  camp_ga_brand: { cpc: 1.1, ctr: 0.061, dailyBudget: 90 },
  camp_meta_mba: { cpc: 1.05, ctr: 0.014, dailyBudget: 150 },
  camp_meta_dm: { cpc: 0.95, ctr: 0.015, dailyBudget: 110 },
  camp_meta_retarget: { cpc: 0.75, ctr: 0.021, dailyBudget: 70 },
  camp_li_mba: { cpc: 6.8, ctr: 0.0052, dailyBudget: 180 },
  camp_li_eng: { cpc: 6.2, ctr: 0.0048, dailyBudget: 90 },
  camp_li_cs: { cpc: 5.9, ctr: 0.0055, dailyBudget: 120 },
};

const LANDING_PAGE_BY_PROGRAMME = new Map(
  PROGRAMMES.map((p) => [p.id, landingPageForProgramme(p.id)])
);

function campaignLandingPage(campaign: Campaign): string {
  if (campaign.programmeId) {
    return LANDING_PAGE_BY_PROGRAMME.get(campaign.programmeId) ?? "lp_home";
  }
  if (campaign.channel === "meta" && campaign.id === "camp_meta_retarget") return "lp_info";
  if (campaign.channel === "google_ads" && campaign.id === "camp_ga_brand") return "lp_home";
  return "lp_info";
}

const NON_PAID_LANDING_WEIGHTS: [string, number][] = [
  ["lp_home", 30],
  ["lp_mba", 12],
  ["lp_ba", 10],
  ["lp_cs", 10],
  ["lp_ds", 9],
  ["lp_eng", 7],
  ["lp_dm", 8],
  ["lp_info", 8],
  ["lp_webinar", 4],
  ["lp_about", 2],
];

const DEVICE_WEIGHTS: [("desktop" | "mobile" | "tablet"), number][] = [
  ["desktop", 52],
  ["mobile", 43],
  ["tablet", 5],
];

const COUNTRY_WEIGHTS: [string, number][] = COUNTRIES.map(([c, w]) => [c, w as number]);

const FORMS_BY_LANDING = new Map<string, typeof FORMS>();
for (const f of FORMS) {
  const list = FORMS_BY_LANDING.get(f.landingPageId) ?? [];
  list.push(f);
  FORMS_BY_LANDING.set(f.landingPageId, list);
}

function programmeTuition(programmeId: string | null): number {
  switch (programmeId) {
    case "prog_mba":
      return 28000;
    case "prog_eng":
      return 19000;
    case "prog_ba":
      return 16500;
    case "prog_ds":
      return 17500;
    case "prog_cs":
      return 15000;
    case "prog_dm":
      return 9500;
    default:
      return 12000;
  }
}

export function generateDataset(): Dataset {
  const rng = new Rng(SEED);
  const rangeEnd = isoDate(new Date());
  const rangeStart = addDays(rangeEnd, -HISTORY_DAYS);

  const adSpend: AdSpendDaily[] = [];
  const sessions: SessionDaily[] = [];
  const contacts: Contact[] = [];
  const deals: Deal[] = [];

  let contactSeq = 1;
  let dealSeq = 1;

  // ---- Paid channels: ad spend + attributable sessions ----
  for (const campaign of CAMPAIGNS.filter((c) => PAID_CHANNELS.includes(c.channel))) {
    const econ = CHANNEL_ECON[campaign.id];
    if (!econ) continue;
    const start = campaign.startDate > rangeStart ? campaign.startDate : rangeStart;
    const end = campaign.endDate && campaign.endDate < rangeEnd ? campaign.endDate : rangeEnd;
    const landingPageId = campaignLandingPage(campaign);

    for (const date of daysBetween(start, end)) {
      const anomaly = campaign.channel === "meta" && isAnomalyWindow(date, rangeEnd);
      const cpcMultiplier = anomaly ? 1.55 : 1;
      const ctrMultiplier = anomaly ? 0.72 : 1;

      const spend =
        econ.dailyBudget *
        weekdaySeasonality(date) *
        trendFactor(date, campaign.startDate > rangeStart ? campaign.startDate : rangeStart, end) *
        rng.range(0.82, 1.18);

      const cpc = econ.cpc * cpcMultiplier * rng.range(0.9, 1.1);
      const ctr = econ.ctr * ctrMultiplier * rng.range(0.9, 1.1);
      const clicks = Math.max(0, Math.round(spend / cpc));
      const impressions = Math.max(clicks, Math.round(clicks / Math.max(ctr, 0.001)));

      adSpend.push({
        date,
        channel: campaign.channel,
        campaignId: campaign.id,
        spend: Math.round(spend * 100) / 100,
        impressions,
        clicks,
      });

      // click -> session loss (tracking/bot filtering)
      const landingRate = rng.range(0.8, 0.95);
      const totalSessions = Math.round(clicks * landingRate);
      if (totalSessions <= 0) continue;

      const subRows = 3;
      let remaining = totalSessions;
      for (let i = 0; i < subRows; i++) {
        const portion = i === subRows - 1 ? remaining : Math.round(totalSessions / subRows);
        remaining -= portion;
        if (portion <= 0) continue;
        const engagedRate = anomaly ? rng.range(0.35, 0.48) : rng.range(0.5, 0.68);
        const engaged = Math.round(portion * engagedRate);
        const hasForm = FORMS_BY_LANDING.has(landingPageId);
        const formViewRate = hasForm ? rng.range(0.32, 0.55) : 0;
        const formViews = Math.round(engaged * formViewRate);

        const trackedLandingPage = rng.bool(0.96) ? landingPageId : null;
        sessions.push({
          date,
          channel: campaign.channel,
          campaignId: campaign.id,
          landingPageId: trackedLandingPage,
          device: rng.weightedPick(DEVICE_WEIGHTS),
          country: rng.weightedPick(COUNTRY_WEIGHTS),
          sessions: portion,
          engagedSessions: engaged,
          formViews: trackedLandingPage ? formViews : 0,
        });

        contactSeq = emitContacts({
          rng,
          date,
          channel: campaign.channel,
          campaignId: campaign.id,
          landingPageId: trackedLandingPage,
          formViews,
          submissionRateRange: anomaly ? [0.025, 0.045] : [0.04, 0.08],
          contacts,
          deals,
          contactSeq,
          dealSeqRef: { get: () => dealSeq, set: (v) => (dealSeq = v) },
        });
      }
    }
  }

  // ---- Non-paid channels: organic / direct / referral / other ----
  const nonPaidBase: Record<string, { base: number; growth: number }> = {
    organic: { base: 150, growth: 1.5 },
    direct: { base: 95, growth: 1.15 },
    referral: { base: 42, growth: 1.2 },
    other: { base: 16, growth: 1.05 },
  };

  for (const [channel, cfg] of Object.entries(nonPaidBase) as [Channel, { base: number; growth: number }][]) {
    for (const date of daysBetween(rangeStart, rangeEnd)) {
      const total = Math.round(
        cfg.base * weekdaySeasonality(date) * trendFactor(date, rangeStart, rangeEnd) * cfg.growth * rng.range(0.8, 1.2)
      );
      if (total <= 0) continue;
      const subRows = 3;
      let remaining = total;
      for (let i = 0; i < subRows; i++) {
        const portion = i === subRows - 1 ? remaining : Math.round(total / subRows);
        remaining -= portion;
        if (portion <= 0) continue;
        const landingPageId = rng.weightedPick(NON_PAID_LANDING_WEIGHTS);
        const trackedLandingPage = rng.bool(0.96) ? landingPageId : null;
        const engagedRate = rng.range(0.55, 0.75); // organic/direct visitors skew higher-intent
        const engaged = Math.round(portion * engagedRate);
        const hasForm = FORMS_BY_LANDING.has(landingPageId);
        const formViewRate = hasForm ? rng.range(0.3, 0.5) : 0;
        const formViews = trackedLandingPage ? Math.round(engaged * formViewRate) : 0;

        sessions.push({
          date,
          channel,
          campaignId: null,
          landingPageId: trackedLandingPage,
          device: rng.weightedPick(DEVICE_WEIGHTS),
          country: rng.weightedPick(COUNTRY_WEIGHTS),
          sessions: portion,
          engagedSessions: engaged,
          formViews,
        });

        contactSeq = emitContacts({
          rng,
          date,
          channel,
          campaignId: null,
          landingPageId: trackedLandingPage,
          formViews,
          submissionRateRange: channel === "referral" ? [0.09, 0.14] : [0.06, 0.11],
          contacts,
          deals,
          contactSeq,
          dealSeqRef: { get: () => dealSeq, set: (v) => (dealSeq = v) },
        });
      }
    }
  }

  // ---- Email channel: driven by campaign sends, weekly cadence ----
  for (const campaign of CAMPAIGNS.filter((c) => c.channel === "email")) {
    const start = campaign.startDate > rangeStart ? campaign.startDate : rangeStart;
    for (const date of daysBetween(start, rangeEnd)) {
      const isSendDay = dayOfWeek(date) === 2; // Tuesday sends
      const base = isSendDay ? rng.range(60, 110) : rng.range(5, 20);
      const total = Math.round(base * trendFactor(date, start, rangeEnd));
      if (total <= 0) continue;
      const landingPageId = rng.weightedPick(NON_PAID_LANDING_WEIGHTS);
      const trackedLandingPage = rng.bool(0.96) ? landingPageId : null;
      const engaged = Math.round(total * rng.range(0.6, 0.8));
      const hasForm = FORMS_BY_LANDING.has(landingPageId);
      const formViews = trackedLandingPage ? Math.round(engaged * (hasForm ? rng.range(0.35, 0.55) : 0)) : 0;

      sessions.push({
        date,
        channel: "email",
        campaignId: campaign.id,
        landingPageId: trackedLandingPage,
        device: rng.weightedPick(DEVICE_WEIGHTS),
        country: rng.weightedPick(COUNTRY_WEIGHTS),
        sessions: total,
        engagedSessions: engaged,
        formViews,
      });

      contactSeq = emitContacts({
        rng,
        date,
        channel: "email",
        campaignId: campaign.id,
        landingPageId: trackedLandingPage,
        formViews,
        submissionRateRange: [0.08, 0.15],
        contacts,
        deals,
        contactSeq,
        dealSeqRef: { get: () => dealSeq, set: (v) => (dealSeq = v) },
      });
    }
  }

  injectDataQualityIssues(rng, contacts);

  return {
    generatedAt: new Date().toISOString(),
    rangeStart,
    rangeEnd,
    programmes: PROGRAMMES,
    campaigns: CAMPAIGNS,
    landingPages: LANDING_PAGES,
    forms: FORMS,
    adSpend,
    sessions,
    contacts,
    deals,
  };
}

function emitContacts(args: {
  rng: Rng;
  date: string;
  channel: Channel;
  campaignId: string | null;
  landingPageId: string | null;
  formViews: number;
  submissionRateRange: [number, number];
  contacts: Contact[];
  deals: Deal[];
  contactSeq: number;
  dealSeqRef: { get: () => number; set: (v: number) => void };
}): number {
  const { rng, date, channel, campaignId, landingPageId, formViews, submissionRateRange, contacts, deals } = args;
  if (formViews <= 0 || landingPageId === null) return args.contactSeq;

  const forms = FORMS_BY_LANDING.get(landingPageId);
  if (!forms || forms.length === 0) return args.contactSeq;

  const rate = rng.range(submissionRateRange[0], submissionRateRange[1]);
  const expected = formViews * rate;
  const count = Math.floor(expected) + (rng.bool(expected - Math.floor(expected)) ? 1 : 0);

  let seq = args.contactSeq;
  let dealSeq = args.dealSeqRef.get();

  for (let i = 0; i < count; i++) {
    const form = rng.pick(forms);
    const programmeId = form.programmeId;
    const isNewsletter = form.id === "form_newsletter";

    // originalSource: 75% same as latest touch, 25% an earlier discovery touch
    let originalSource: Channel | "unknown" = channel;
    let originalCampaignId: string | null = campaignId;
    if (rng.bool(0.25)) {
      originalSource = rng.weightedPick([
        ["organic", 45],
        ["direct", 30],
        ["referral", 15],
        ["email", 10],
      ]) as Channel;
      originalCampaignId = null;
    }

    let lifecycleStage: LifecycleStage = isNewsletter && rng.bool(0.85) ? "subscriber" : "lead";
    let qualifiedDate: string | null = null;

    if (lifecycleStage === "lead") {
      if (rng.bool(0.42)) {
        lifecycleStage = "mql";
        qualifiedDate = addDays(date, rng.int(1, 6));
        if (rng.bool(0.48)) {
          lifecycleStage = "sql";
          if (rng.bool(0.4)) {
            lifecycleStage = "opportunity";
            const dealCreate = addDays(date, rng.int(7, 21));
            const amount = Math.round(
              programmeTuition(programmeId) * rng.range(0.85, 1.05)
            );
            let stage: Deal["stage"] = "open";
            let closeDate: string | null = null;
            if (rng.bool(0.55)) {
              closeDate = addDays(dealCreate, rng.int(10, 45));
              if (closeDate <= new Date().toISOString().slice(0, 10)) {
                stage = rng.bool(0.42) ? "won" : "lost";
                if (stage === "won") lifecycleStage = "customer";
              } else {
                closeDate = null;
              }
            }
            deals.push({
              id: `deal_${dealSeq++}`,
              contactId: `contact_${seq}`,
              stage,
              amount,
              createDate: dealCreate,
              closeDate,
            });
          }
        }
      }
    }

    contacts.push({
      id: `contact_${seq}`,
      email: `lead${seq}@example.com`,
      createDate: date,
      lifecycleStage,
      leadStatus:
        lifecycleStage === "mql" || lifecycleStage === "sql"
          ? "OPEN"
          : lifecycleStage === "opportunity" || lifecycleStage === "customer"
            ? "IN_PROGRESS"
            : "NEW",
      originalSource,
      originalCampaignId,
      latestSource: channel,
      latestCampaignId: campaignId,
      programmeId,
      landingPageId,
      formId: form.id,
      device: rng.weightedPick(DEVICE_WEIGHTS),
      country: rng.weightedPick(COUNTRY_WEIGHTS),
      qualifiedDate,
      flags: {
        missingUtm: false,
        unknownSource: false,
        missingLifecycleStage: false,
        unassigned: false,
        missingLandingPage: false,
        duplicateOf: null,
      },
    });
    seq++;
  }

  args.dealSeqRef.set(dealSeq);
  return seq;
}

function injectDataQualityIssues(rng: Rng, contacts: Contact[]) {
  const original = contacts.length;

  for (const c of contacts) {
    if (c.latestSource !== "unknown" && rng.bool(0.03)) {
      c.originalSource = "unknown";
      c.latestSource = "unknown";
      c.originalCampaignId = null;
      c.latestCampaignId = null;
      c.flags.unknownSource = true;
      continue;
    }
    if (c.latestCampaignId && rng.bool(0.04)) {
      c.originalCampaignId = null;
      c.latestCampaignId = null;
      c.flags.missingUtm = true;
    }
    if (c.lifecycleStage !== null && rng.bool(0.02)) {
      c.lifecycleStage = null;
      c.flags.missingLifecycleStage = true;
    }
    if (rng.bool(0.03)) {
      c.flags.unassigned = true;
    }
    if (c.landingPageId && rng.bool(0.02)) {
      c.landingPageId = null;
      c.flags.missingLandingPage = true;
    }
  }

  // Literal duplicates: clone a sample of existing contacts with a near-identical email.
  const dupCandidates = contacts.slice(0, original).filter((_, i) => i % 41 === 0);
  let dupSeq = contacts.length + 1;
  for (const orig of dupCandidates) {
    contacts.push({
      ...orig,
      id: `contact_${dupSeq}`,
      email: orig.email.replace("@", "+2@"),
      createDate: addDays(orig.createDate, rng.int(1, 5)),
      flags: { ...orig.flags, duplicateOf: orig.id },
    });
    dupSeq++;
  }
}
