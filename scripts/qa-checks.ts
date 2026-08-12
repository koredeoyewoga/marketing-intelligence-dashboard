import { generateDataset } from "../src/lib/mock/generate";
import { defaultFilterState } from "../src/lib/filters";
import { channelPerformance, campaignPerformance, coreTotals, dataQualitySummary, computeKpis, sumBy } from "../src/lib/metrics";

const dataset = generateDataset();
const f = defaultFilterState(dataset);
let failures = 0;

function check(label: string, pass: boolean) {
  console.log(`${pass ? "PASS" : "FAIL"} — ${label}`);
  if (!pass) failures++;
}

// 1. Channel leads sum to the same total as the funnel's Leads stage.
const totals = coreTotals(dataset, f);
const channels = channelPerformance(dataset, f);
const channelLeadSum = sumBy(channels, (c) => c.leads);
check(`Channel-table leads (${channelLeadSum}) reconcile with core totals leads (${totals.leads})`, channelLeadSum === totals.leads);

// 2. Campaign spend sums to less than or equal to total spend (campaigns are a subset — brand/retargeting excluded from programme, not from channel).
const campaigns = campaignPerformance(dataset, f);
const campaignSpendSum = sumBy(campaigns, (c) => c.spend);
check(`Campaign-table spend (${campaignSpendSum.toFixed(2)}) <= total spend (${totals.spend.toFixed(2)})`, campaignSpendSum <= totals.spend + 0.01);

// 3. Zero-result filter slice never produces NaN/Infinity.
const emptySlice = { ...f, channels: ["other" as const], programmeIds: ["prog_mba"] };
const kpisEmpty = computeKpis(dataset, emptySlice);
const anyNaN = Object.values(kpisEmpty).some((k) => Number.isNaN(k.current) || k.current === Infinity);
check("Zero-result filter slice produces no NaN/Infinity", !anyNaN);

// 4. Duplicate contacts are flagged and traceable to their original.
const dq = dataQualitySummary(dataset, f);
const dupContacts = dataset.contacts.filter((c) => c.flags.duplicateOf !== null);
const allDupsResolvable = dupContacts.every((c) => dataset.contacts.some((o) => o.id === c.flags.duplicateOf));
check(`Duplicate contacts (${dupContacts.length} in full dataset, ${dq.duplicates} in default 30d window) all resolve to a real original`, allDupsResolvable);

// 5. Every contact with a non-null landingPageId references a real landing page.
const lpIds = new Set(dataset.landingPages.map((l) => l.id));
const badLp = dataset.contacts.filter((c) => c.landingPageId && !lpIds.has(c.landingPageId));
check("Every contact.landingPageId resolves to a real landing page", badLp.length === 0);

// 6. Every deal references a real contact.
const contactIds = new Set(dataset.contacts.map((c) => c.id));
const orphanDeals = dataset.deals.filter((d) => !contactIds.has(d.contactId));
check("Every deal references a real contact", orphanDeals.length === 0);

// 7. Lifecycle stage progression is monotonic-consistent: every NON-DUPLICATE 'customer'
// has a won deal. Duplicate contacts intentionally clone a lifecycle stage without a matching
// deal record (a duplicate CRM record referencing someone else's deal is realistic dirty data,
// and exactly what the Data Quality Monitor exists to catch) — that is not a generator bug.
const customers = dataset.contacts.filter((c) => c.lifecycleStage === "customer" && c.flags.duplicateOf === null);
const customersWithWonDeal = customers.filter((c) => dataset.deals.some((d) => d.contactId === c.id && d.stage === "won"));
check(`Every non-duplicate 'customer' contact (${customers.length}) has a matching won deal`, customersWithWonDeal.length === customers.length);

// 8. Unknown-source leads must still be visible in the channel table's total (as their own row), not silently dropped.
const unknownRow = channels.find((c) => c.channel === "unknown");
const knownRowLeadSum = sumBy(
  channels.filter((c) => c.channel !== "unknown"),
  (c) => c.leads
);
check(
  `Channel table (incl. Unknown row: ${unknownRow?.leads ?? 0} leads) fully reconciles with core totals leads (${totals.leads})`,
  knownRowLeadSum + (unknownRow?.leads ?? 0) === totals.leads
);

console.log(`\n${failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`}`);
process.exit(failures === 0 ? 0 : 1);
