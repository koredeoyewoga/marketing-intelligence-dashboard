import { generateDataset } from "../src/lib/mock/generate";
import { defaultFilterState } from "../src/lib/filters";
import { computeKpis, computeFunnel, channelPerformance, dataQualitySummary, sumBy } from "../src/lib/metrics";

const dataset = generateDataset();
console.log("range:", dataset.rangeStart, "->", dataset.rangeEnd);
console.log("adSpend rows:", dataset.adSpend.length);
console.log("session rows:", dataset.sessions.length);
console.log("contacts:", dataset.contacts.length);
console.log("deals:", dataset.deals.length);
console.log("total spend (all time):", Math.round(sumBy(dataset.adSpend, (r) => r.spend)));

const f = defaultFilterState(dataset);
console.log("\n--- KPIs (last 30d vs prev 30d) ---");
console.log(JSON.stringify(computeKpis(dataset, f), null, 2));

console.log("\n--- Funnel (last 30d) ---");
const funnel = computeFunnel(dataset, f);
console.log("paid reach:", funnel.paidReach);
console.table(funnel.stages.map((s) => ({ stage: s.label, value: s.value, conv: s.conversionFromPrevious })));

console.log("\n--- Channel performance (last 30d) ---");
console.table(channelPerformance(dataset, f));

console.log("\n--- Data quality (last 30d) ---");
console.log(dataQualitySummary(dataset, f));

// zero-division sanity: a filter combo with no matching data must not throw / NaN
const empty = { ...f, channels: ["other" as const], programmeIds: ["prog_mba"] };
const kpisEmpty = computeKpis(dataset, empty);
console.log("\n--- Empty-slice KPI safety check (cpl current) ---", kpisEmpty.cpl.current);
if (Number.isNaN(kpisEmpty.cpl.current as number)) throw new Error("NaN leaked through safeDiv");
