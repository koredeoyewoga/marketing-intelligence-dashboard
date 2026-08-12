# Marketing Command Centre

An executive marketing intelligence dashboard: it connects HubSpot, Google Ads,
Meta Ads, LinkedIn Ads, and website analytics into one funnel — Advertising →
Website Engagement → Inquiry → Lead → Lifecycle Progression → Conversion — and
answers the questions a CMO actually asks (spend, source, cost per lead, best
campaigns/programmes/landing pages, what changed, what to investigate) rather
than presenting a stack of disconnected charts.

## Stack

Next.js 16 (App Router) + TypeScript + Tailwind CSS v4, Radix UI, Recharts, Zustand.

## Getting started

```bash
npm install
npm run dev
```

Visit http://localhost:3000 (or whatever port you pass, e.g. `npm run dev -- -p 3001`).

No environment variables or database are required to run this — see "What's real
vs. what's mocked" below.

## What's real vs. what's mocked

| Area | Status |
|---|---|
| Filtering, KPI math, funnel, channel/campaign/programme/landing-page/form tables | Real — computed live from the dataset for whatever filters are active |
| Executive Insights & Anomaly Detection | Real — a rule engine in `src/lib/insights.ts` that reads computed metrics; every line you see is generated from actual numbers for the current filter selection, never pre-written copy |
| Data Quality Monitor | Real — counts and samples data-quality defects that are genuinely present in the dataset |
| **The dataset itself** | **Mocked.** `src/lib/mock/generate.ts` produces a deterministic, seeded ~15-month synthetic dataset (ad spend, sessions, CRM contacts, deals) — not a live HubSpot/Ads/GA4 connection. See [`CLAUDE.md`](CLAUDE.md) for the swap-in path to real APIs; it's a single-file change (`src/lib/data-source.ts`) because every page reads through one interface. |
| AI Marketing Analyst panel | Rule-based today, not a live model call — see `src/lib/ai-analyst.ts` for the swap-in point |

The mock data is intentionally imperfect: it includes a genuine cost-per-lead
spike on one channel in the last few weeks, a handful of underperforming
campaigns/landing pages, and realistic data-quality defects (missing UTMs,
unknown sources, duplicate leads) — so the Insights, Anomaly, and Data Quality
pages have real things to surface rather than empty states.

## Useful scripts

```bash
npm run build      # production build
npm run lint        # eslint
npx tsc --noEmit    # type-check
npx tsx scripts/smoke-test-dataset.ts   # print KPIs/funnel/channel table to the console for a quick sanity check
```

## Project layout

- `src/app/(dashboard)/` — one route per report: Executive Overview, Marketing
  Funnel, Channel/Campaign/Programme/Landing Page/Form Performance, Attribution,
  Trend Analysis, Insights & Alerts, AI Marketing Analyst, Data Quality Monitor
- `src/components/` — `ui/` (design-system primitives), `layout/` (sidebar + mobile
  shell), `filters/` (the global filter bar), `kpi/`, `funnel/`, `charts/`,
  `insights/`, `drilldown/`
- `src/lib/` — `types.ts` (data model), `metrics.ts` (all calculations),
  `insights.ts` (rule-based insights/anomalies), `ai-analyst.ts`, `filters.ts`
  (date-range logic), `data-source.ts` (the API seam), `mock/` (synthetic data
  generator)
- `src/store/` — Zustand filter state
- `docs/reporting-logic.md` — every formula and how nulls/zeros are handled
- `docs/qa-checklist.md` — what was validated, and known limitations

## Design system

Colors, categorical series assignment, and chart conventions are CSS custom
properties in `src/app/globals.css`, following a validated colorblind-safe
categorical palette with light/dark variants. Channel colors are fixed (Google
Ads is always the same blue, Meta always the same orange, etc.) regardless of
which filters are active.

See [`CLAUDE.md`](CLAUDE.md) for architecture, conventions, and how to extend
this (add a data source, add a report page, add a metric).
