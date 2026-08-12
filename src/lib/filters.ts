import type { Channel, Dataset, Device, LifecycleStage } from "./types";

export type DatePreset =
  | "today"
  | "7d"
  | "30d"
  | "90d"
  | "this_month"
  | "last_month"
  | "this_quarter"
  | "this_year"
  | "custom";

export interface FilterState {
  preset: DatePreset;
  from: string;
  to: string;
  comparePrevPeriod: boolean;
  channels: Channel[];
  campaignIds: string[];
  programmeIds: string[];
  leadSources: (Channel | "unknown")[];
  landingPageIds: string[];
  devices: Device[];
  countries: string[];
  lifecycleStages: LifecycleStage[];
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function addDays(dateIso: string, days: number): string {
  const d = new Date(dateIso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return iso(d);
}
function startOfMonth(dateIso: string): string {
  const d = new Date(dateIso + "T00:00:00Z");
  return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)));
}
function endOfMonth(dateIso: string): string {
  const d = new Date(dateIso + "T00:00:00Z");
  return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
}
function startOfQuarter(dateIso: string): string {
  const d = new Date(dateIso + "T00:00:00Z");
  const q = Math.floor(d.getUTCMonth() / 3);
  return iso(new Date(Date.UTC(d.getUTCFullYear(), q * 3, 1)));
}
function startOfYear(dateIso: string): string {
  const d = new Date(dateIso + "T00:00:00Z");
  return iso(new Date(Date.UTC(d.getUTCFullYear(), 0, 1)));
}

export function resolvePreset(preset: DatePreset, today: string, custom?: { from: string; to: string }): { from: string; to: string } {
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "7d":
      return { from: addDays(today, -6), to: today };
    case "30d":
      return { from: addDays(today, -29), to: today };
    case "90d":
      return { from: addDays(today, -89), to: today };
    case "this_month":
      return { from: startOfMonth(today), to: today };
    case "last_month": {
      const lastMonthDay = startOfMonth(addDays(startOfMonth(today), -1));
      return { from: lastMonthDay, to: endOfMonth(lastMonthDay) };
    }
    case "this_quarter":
      return { from: startOfQuarter(today), to: today };
    case "this_year":
      return { from: startOfYear(today), to: today };
    case "custom":
      return custom ?? { from: addDays(today, -29), to: today };
  }
}

export function previousPeriod(from: string, to: string): { from: string; to: string } {
  const days = daysInclusive(from, to);
  return { from: addDays(from, -days), to: addDays(from, -1) };
}

export function daysInclusive(from: string, to: string): number {
  const a = new Date(from + "T00:00:00Z").getTime();
  const b = new Date(to + "T00:00:00Z").getTime();
  return Math.round((b - a) / 86400000) + 1;
}

export function defaultFilterState(dataset: Dataset): FilterState {
  const today = dataset.rangeEnd;
  const { from, to } = resolvePreset("30d", today);
  return {
    preset: "30d",
    from,
    to,
    comparePrevPeriod: true,
    channels: [],
    campaignIds: [],
    programmeIds: [],
    leadSources: [],
    landingPageIds: [],
    devices: [],
    countries: [],
    lifecycleStages: [],
  };
}

export const DATE_PRESET_LABELS: Record<DatePreset, string> = {
  today: "Today",
  "7d": "7 Days",
  "30d": "30 Days",
  "90d": "90 Days",
  this_month: "This Month",
  last_month: "Last Month",
  this_quarter: "This Quarter",
  this_year: "This Year",
  custom: "Custom",
};
