# Marketing Command Centre — CLAUDE.md

Executive marketing intelligence dashboard connecting HubSpot, Google/Meta/LinkedIn
Ads, and GA4-style website analytics into one funnel: Advertising → Website
Engagement → Inquiry → Lead → Lifecycle Progression → Conversion → Cost Efficiency.

Read this before making changes — it explains the one seam that matters (the data
source), the conventions every page follows, and the two "future work" hooks
(real API connectors, a live LLM) that are deliberately stubbed rather than half-built.

## Stack

Next.js 16 (App Router) + TypeScript + Tailwind v4, Radix UI primitives (hand-themed,
no default shadcn look), Recharts for charts, Zustand for filter state.

## Current status: mock data

Every number on every page comes from a **deterministic synthetic dataset**
(`src/lib/mock/generate.ts`, seeded, ~15 months of daily data), not live APIs. This
was a deliberate choice for a first build: it lets every report, chart, insight rule,
and anomaly rule be built and validated against realistic-shaped data before any API
credentials exist. See "Going live" below for the swap-in path — it does not require
touching any page or component.

**Nothing here is fabricated at the reporting layer.** The mock generator injects
real, findable patterns on purpose — a genuine Meta CPL spike in the last 21 days,
~8% of contacts with data-quality defects (missing UTM, unknown source, duplicates,
etc.), a realistic lag between lead creation and deal closure — specifically so the
Insights, Anomaly Detection, and Data Quality Monitor pages have real things to find
rather than static copy. The rule engines in `src/lib/insights.ts` only ever read
numbers computed by `src/lib/metrics.ts`; they never contain hardcoded observations.

## Architecture — the one seam

```
src/lib/mock/generate.ts   → synthetic Dataset (dev-time proxy for real APIs)
src/lib/data-source.ts     → MarketingDataSource interface (the seam)
src/lib/types.ts           → the shared Dataset shape everything else reads
src/lib/metrics.ts         → filtering + every calculation, safe against div-by-zero
src/lib/insights.ts        → rule-based Executive Insights + Anomaly Detection
src/lib/ai-analyst.ts      → rule-based "AI Marketing Analyst" panel
src/store/filter-store.ts  → global filter bar state (Zustand)
src/app/(dashboard)/       → one route per report section
```

Every page reads data through `useDataset()` (the full `Dataset`, fetched once
server-side in `(dashboard)/layout.tsx`) and `useFilters()` (the current global
filter selection), then calls a function in `metrics.ts` to get the rows it needs.
No page ever reads `src/lib/mock/*` directly.

### Going live

Implement `MarketingDataSource` (`src/lib/data-source.ts`) against real HubSpot
(contacts/deals/forms/campaigns), Google/Meta/LinkedIn Ads, and GA4 APIs, most
likely fetching on a schedule into a small database or cache — none of those APIs
are fast or cheap enough to hit on every page load. Swap the `dataSource` export at
the bottom of that file. Because every page depends on the `Dataset` shape in
`types.ts` and not on the mock generator, this is the only file that changes.

Adding a sixth data source (e.g. a CRM the client adds later) means: add fields to
the relevant entity in `types.ts`, extend the real connector, extend the mock
generator to match (so dev/demo data keeps exercising the new field), and extend
the relevant `metrics.ts` function. Nothing about the page/component layer changes.

## Conventions

- **Never divide without a guard.** Use `safeDiv` (returns `null` on zero
  denominator) or `safeCost` (also returns `null` on zero *numerator* — a £0
  cost-per-lead reads as "best channel" when it actually means "not a paid
  channel," which is a real bug this codebase hit once; see `metrics.ts`). Every
  formatter (`formatCurrency`, `formatPercent`, `formatNumber`) renders `null` as
  `"—"`. Never render a raw `NaN` or `Infinity`.
- **Categorical channel colors are fixed**, never reassigned by a filter — see
  `CHANNEL_SERIES` in `types.ts`. A filtered-down chart keeps each channel's color;
  it does not repaint survivors.
- **Number/date formatting always goes through `src/lib/format.ts`** with an
  explicit locale (`en-GB`) and, for anything server-rendered, an explicit
  `timeZone`. A bare `.toLocaleString()` on a server-rendered value is a hydration
  bug waiting to happen the day this deploys somewhere with a different default
  locale/timezone than the dev machine — this bit the build once already.
- **Insights and anomalies are computed, never authored.** If you add a new rule
  to `insights.ts`, it must read a number `metrics.ts` computed and skip itself
  (not print a placeholder) when its precondition isn't met.
- **The AI Analyst is a rule engine, not a model call.** `answerQuestion()` in
  `ai-analyst.ts` maps a fixed question to a deterministic function over
  `metrics.ts` output. Wiring a real Claude API call means keeping the
  computation in TypeScript and having the model narrate/cite those numbers —
  not asking it to compute CPL itself.
- **Mobile nav**: the sidebar is `hidden lg:block`; below `lg` it's a slide-in
  drawer (`DashboardShell`). Any new page goes under `src/app/(dashboard)/` to
  inherit the filter bar + nav shell automatically.

## Adding a new report page

1. Add a `*Row` interface + aggregation function to `metrics.ts` (filter the
   relevant dataset arrays with the existing `filterAdSpend`/`filterSessions`/
   `filterContacts` helpers, then group and compute).
2. Add a route under `src/app/(dashboard)/<name>/page.tsx` — client component,
   `useDataset()` + `useFilters()`, render a `Card` + sortable table (see
   `use-sorted-rows.ts` + `SortHeader` for the pattern used on every table page).
3. Add a nav entry in `src/components/layout/sidebar.tsx`.
4. If the page needs drill-down, reuse `DrilldownDialog` — it takes any `Contact[]`.

## Commands

```
npm run dev      # local dev server
npm run build    # production build (also the closest thing to a full type-check)
npm run lint     # eslint
npx tsc --noEmit # type-check only
npx tsx scripts/smoke-test-dataset.ts   # sanity-check the generator + metrics
```

## Further reading

- [`docs/reporting-logic.md`](docs/reporting-logic.md) — every formula, exactly
  as computed, and how nulls/zeros are handled.
- [`docs/qa-checklist.md`](docs/qa-checklist.md) — what was validated before this
  was considered a working v1, and the known limitations that are documented
  rather than hidden.
- [`README.md`](README.md) — setup and what's real vs. mocked.
