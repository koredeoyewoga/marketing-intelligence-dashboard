# QA checklist

What was actually checked before calling this a working v1, and what it found —
including the three real bugs that check turned up, so the fixes are traceable
rather than just claimed. Re-run the automated portion any time with:

```bash
npx tsx scripts/qa-checks.ts
```

## Automated checks (`scripts/qa-checks.ts`)

| # | Check | Result |
|---|---|---|
| 1 | Channel-table leads reconcile with core KPI leads total | **PASS** (after fix — see below) |
| 2 | Campaign-table spend never exceeds total spend | PASS |
| 3 | A filter combination matching zero records produces `null`, never `NaN`/`Infinity` | PASS |
| 4 | Every duplicate-flagged contact resolves to a real original contact | PASS |
| 5 | Every `contact.landingPageId` resolves to a real landing page | PASS |
| 6 | Every deal references a real contact | PASS |
| 7 | Every non-duplicate `customer`-stage contact has a matching won deal | PASS (after excluding duplicates — see below) |
| 8 | Channel table (incl. the "Unknown" row) fully reconciles with core totals | **PASS** (after fix — see below) |

## Bugs this checklist actually caught

Documented rather than swept under the rug, because a QA section that only ever
says "all good" isn't credible:

1. **Funnel showed a 159% "conversion" from Clicks to Sessions.** Impressions/
   Clicks are paid-only; Sessions includes organic/direct/referral/email traffic,
   so chaining them as one strictly-decreasing funnel produced an impossible
   number. Fixed by splitting "Paid Reach" out from the main site/lifecycle
   funnel — see `docs/reporting-logic.md`.
2. **Non-paid channels showed "£0.00 CPL" and got badged "Best CPL."**
   `spend / leads` with `spend = 0` is mathematically `0`, but a channel with no
   spend isn't "free" — the metric doesn't apply. Fixed by adding `safeCost()`,
   which treats a zero *numerator* the same as a zero denominator (`null`, not
   `0`) for every cost-per-X metric.
3. **17 leads with a corrupted/lost source (`latestSource: "unknown"`) were
   silently excluded from the Channel Performance table**, causing table leads
   (513) to undercount the real total (530) — check #1 above. Fixed by adding an
   explicit "Unknown" row rather than hiding the discrepancy.
4. **A ref-during-render pattern in `DatasetProvider`** tripped
   `react-hooks/refs` in ESLint (`Cannot access refs during render`) — accessing
   `ref.current` outside an effect/handler is unsafe under React's concurrent
   rendering. Fixed by moving initialization fully into `useEffect`.
5. **The sidebar didn't collapse on mobile**, leaving only 135px of a 375px
   viewport for actual content. Fixed with a proper `hidden lg:block` sidebar +
   slide-in drawer (`DashboardShell`), verified at 375×812.
6. **`.toLocaleString()` calls without an explicit locale/timezone** on values
   rendered as part of the initial server-rendered HTML (Funnel page, Homepage,
   Insights, dataset-generated timestamp) are a latent hydration-mismatch risk —
   the browser's default locale and the server process's default locale/timezone
   aren't guaranteed to match in production, even though they happen to match on
   a single dev machine. Fixed by routing all such values through
   `src/lib/format.ts` (explicit `en-GB` locale) or an explicit `timeZone: "UTC"`.

Check #7 initially failed too, but investigation showed the 3 "failing" records
were all duplicate-flagged contacts that clone a customer's lifecycle stage
without their own deal record — which is realistic dirty data the Data Quality
Monitor is supposed to catch, not a generator bug. The check was corrected to
exclude duplicates from that invariant rather than the data being "fixed" to hide
the duplicates' effects.

## Manual verification

- **Every page loads with zero console errors**, checked via a fresh browser tab
  (not one with accumulated HMR history) for: Executive Overview, Funnel,
  Channels, Campaigns, Programmes, Landing Pages, Forms, Attribution, Trends,
  Insights & Alerts, AI Marketing Analyst, Data Quality Monitor.
- **Drill-down** verified on the Funnel, Channel, and Campaign pages — clicking
  a row opens a dialog with the correct underlying contact records.
- **AI Analyst preset questions** verified to return answers that cite real
  numbers matching what the Channel/Campaign/Trend pages show for the same
  period (spot-checked "Why did CPL increase this month?" and "Which campaigns
  should we investigate?" against the Channel Performance and Campaign
  Performance tables directly).
- **Mobile responsive** (375×812): sidebar correctly hides, hamburger menu opens
  a slide-in drawer, no page-level horizontal overflow (`document.body.scrollWidth`
  = viewport width exactly). Wide tables scroll horizontally within their own
  container rather than breaking page layout.
- **Sorting** verified on Channel, Campaign, Programme, Landing Page, and Form
  tables — clicking a column header re-sorts, clicking again reverses direction.
- **Filters**: date presets, compare-to-previous-period toggle, and all eight
  dimension multi-selects verified to actually change every visual on the page
  they're used on (not just the ones with an obvious visual difference).

## Known limitations (documented, not hidden)

- **Attribution is single-touch on each side** (first-touch, last-touch) — not
  true multi-touch. Explained on the Attribution page itself and in
  `docs/reporting-logic.md`, along with what a real multi-touch model would need.
- **Short date-range funnels can show near-zero Converted Leads** — a real
  artifact of sales-cycle lag (see `docs/reporting-logic.md`), not a bug.
- **Form views are estimated**, split evenly across forms hosted on the same
  landing page, since the underlying session data tracks form views per page,
  not per form. Stated on the Form Performance page.
- **No live data source.** Every number is computed from the seeded synthetic
  dataset in `src/lib/mock/generate.ts`, not a real HubSpot/Ads/GA4 connection —
  see [`CLAUDE.md`](../CLAUDE.md) for the swap-in path.
- **AI Marketing Analyst is a rule engine**, not a live model call — see
  `src/lib/ai-analyst.ts`.
- **"Compare totals against source systems"** (spec §21) doesn't apply yet —
  there is no live source system to compare against until real connectors are
  wired in. The equivalent check performed here is internal reconciliation
  (checks #1, #2, #8 above): do the dashboard's own cross-cutting totals agree
  with each other.
