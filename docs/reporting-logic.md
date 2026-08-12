# Reporting logic

Every formula used anywhere in the dashboard, exactly as implemented in
[`src/lib/metrics.ts`](../src/lib/metrics.ts). If a number on a page doesn't match
this document, the document is wrong — file an issue against it, don't trust tribal
knowledge over the code.

## Null and zero handling

Two helpers, both in `metrics.ts`, and every ratio in the app goes through one of them:

- **`safeDiv(numerator, denominator)`** → `null` if `denominator` is 0, otherwise
  `numerator / denominator`. Used for rates: CTR, CPC, visitor-to-lead rate,
  conversion rate, engagement rate.
- **`safeCost(spend, count)`** → `null` if **either** `spend` or `count` is 0 or
  falsy, otherwise `spend / count`. Used for anything "cost per X": CPL, cost per
  qualified lead. This is deliberately stricter than `safeDiv` — a channel with
  £0 spend and real leads (organic, direct, referral, email) would otherwise show
  "£0.00 CPL," which reads as "best channel" when it actually means "not a paid
  channel." That bug shipped once during this build and was caught by manually
  reading the rendered Channel Performance table, not by a type system — it's the
  reason this function exists as a distinct thing from `safeDiv`.

Every formatter in `src/lib/format.ts` (`formatCurrency`, `formatNumber`,
`formatPercent`) renders `null` as `"—"`. No page ever shows a raw `NaN`,
`Infinity`, or `undefined`.

## Core KPIs (Executive Overview)

| Metric | Formula | Notes |
|---|---|---|
| Marketing Spend | Σ `AdSpendDaily.spend` in range | Paid channels only (Google/Meta/LinkedIn) — organic/direct/referral/email carry no spend by construction |
| Impressions | Σ `AdSpendDaily.impressions` | Paid only |
| Clicks | Σ `AdSpendDaily.clicks` | Paid only |
| CTR | `safeDiv(clicks, impressions)` | |
| CPC | `safeDiv(spend, clicks)` | |
| Website Sessions | Σ `SessionDaily.sessions` | **All** channels, unlike Impressions/Clicks — see "Why the Funnel splits Paid Reach from the Session funnel" below |
| Leads | count of `Contact` where `lifecycleStage` is set and not `"subscriber"` | A newsletter-only signup is not counted as a sales lead |
| Inquiries | count of `Contact` where `lifecycleStage` is not `null` | Includes subscribers; excludes contacts with a missing-lifecycle data-quality defect |
| Visitor → Lead Rate | `safeDiv(leads, sessions)` | |
| Cost Per Lead | `safeCost(spend, leads)` | |
| Qualified Leads | count of `Contact` where `lifecycleStage` ∈ {mql, sql, opportunity, customer} | |

Every KPI card also shows a **previous period** value and % change, computed by
re-running the same aggregation over the immediately preceding period of equal
length (`previousPeriod()` in `filters.ts`) when "Compare to previous period" is on.

## Marketing Funnel

**Paid Reach** (Impressions → Clicks) is shown separately from the **Site &
Lifecycle Funnel** (Sessions → Landing Page Visits → Form Submissions →
Inquiries → Leads → Qualified Leads → Converted Leads).

**Why the split:** Impressions and Clicks only exist for paid channels. Sessions
includes organic, direct, referral, and email traffic too. Chaining them as one
strictly-decreasing funnel produced a **159% "conversion"** from Clicks to
Sessions the first time this was built (more site sessions than paid clicks,
because most sessions aren't paid) — a number no CEO should ever see on a funnel
chart. Splitting Paid Reach out fixes this without hiding or misrepresenting
non-paid traffic.

| Stage | Definition |
|---|---|
| Website Sessions | Σ `SessionDaily.sessions`, all channels |
| Landing Page Visits | Σ `SessionDaily.sessions` where `landingPageId` is resolved (excludes untracked/"(not set)" sessions) |
| Form Submissions | count of all `Contact` records created in range (every form submission creates one) |
| Inquiries | count of `Contact` where `lifecycleStage` is not `null` |
| Leads | count of `Contact` where `lifecycleStage` is set and not `"subscriber"` |
| Qualified Leads | count of `Contact` where `lifecycleStage` ∈ {mql, sql, opportunity, customer} |
| Converted Leads | count of `Contact` where `lifecycleStage` = `"customer"` |

Each stage's "conversion from previous" is `safeDiv(stage[i], stage[i-1])`.

**Known limitation, by design, not a bug:** filtering the funnel to a short recent
window (e.g. the last 7–30 days) can show very few or zero Converted Leads. A real
sales cycle here runs contact-creation → MQL (1–6 days) → SQL → Opportunity
(7–21 days after creation) → closed deal (10–45 days after that) — commonly
40–70+ days end to end. A cohort created in the last 30 days mostly hasn't had
time to close yet. This is real-world right-censoring, not a data bug; a 90-day
or quarterly view shows the fuller picture.

## Channel / Campaign / Programme / Landing Page / Form tables

All five follow the same pattern: filter the relevant raw rows
(`filterAdSpend`/`filterSessions`/`filterContacts`) down to the dimension's
records, then compute the same KPI formulas above, scoped to that slice.

- **Programme spend/traffic** is attributed via each campaign's `programmeId` —
  a campaign not tied to a specific programme (e.g. a brand or retargeting
  campaign) contributes to channel/overall totals but not to any one programme's
  row.
- **Landing page spend** is attributed via the campaigns that route traffic to
  that page's programme; pages with no campaign relationship (e.g. informational
  pages) show `cpl: null` rather than a misleading £0.
- **Form views** are not tracked per-form in the underlying session data (a
  landing page's tracked form-view count can host more than one form) — they're
  split evenly across the forms hosted on that page. This is stated on the Form
  Performance page itself, not just here.
- **"Underperforming" / "low conversion" flags** trigger when a row's conversion
  rate is below 50–65% of the field average, with a minimum volume threshold so a
  single-session row can't trigger a false flag.

## Attribution

- **First-touch** = `Contact.originalSource` (the earliest channel on record for that contact).
- **Last-touch** = `Contact.latestSource` (the channel of the session that produced the converting submission).
- The **mismatch rate** shown on the Attribution page (first-touch ≠ last-touch)
  is computed live from the current filter selection, not a fixed claim.
- **This is explicitly a single-touch model on each side**, and the page says so.
  A true multi-touch (linear/time-decay) model needs a persisted, session-linked
  visitor ID across the whole journey — this dataset doesn't reconstruct
  session-by-session paths, only first- and last-touch, which is the honest
  boundary of what the available fields support.

## Executive Insights & Anomaly Detection

Every rule in `src/lib/insights.ts` reads output from `metrics.ts` — nothing is
pre-written. A rule fires only when its threshold and minimum-volume
precondition are met; if nothing qualifies, the page shows **"Insufficient data
to generate this insight"** rather than manufacturing an observation.

Anomaly rules compare the current filtered period against the immediately
preceding period of equal length, per channel:

| Alert | Trigger |
|---|---|
| CPL Alert | CPL up >20% vs prior period (≥3 leads in current period) |
| Conversion Rate Drop | Visitor→lead conversion down >25% (prior period ≥100 sessions) |
| Lead Volume Drop | Leads down to <60% of prior period (prior period ≥5 leads) |
| Traffic Spike | Sessions up >60% vs prior period (prior period ≥50 sessions) |
| Spend Anomaly | Spend changed >50% vs prior period (prior period >£20) |
| Tracking Inconsistencies | >5% of period's leads missing UTM/source/lifecycle/landing page |
| Duplicate Leads | Duplicate-flagged leads are >2% of the period's leads |

Severity (`warning`/`serious`/`critical`) scales with how far past the threshold
the change is — see the specific cutoffs in `generateAnomalies()`.

## AI Marketing Analyst

Answers are assembled in `src/lib/ai-analyst.ts` from the same `metrics.ts`
functions the rest of the app uses — never a live model call in the current
build. Each of the five preset questions maps to a deterministic function; each
one explicitly returns "Insufficient data..." when its precondition (enough
leads, a comparable prior period, etc.) isn't met.
