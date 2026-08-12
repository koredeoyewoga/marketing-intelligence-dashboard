"use client";

import { useMemo } from "react";
import { useDataset } from "@/components/providers/dataset-provider";
import { useFilterStore } from "@/store/filter-store";
import { useFilters } from "@/store/use-filters";
import { DATE_PRESET_LABELS, type DatePreset } from "@/lib/filters";
import { CHANNEL_LABELS, LIFECYCLE_ORDER, type Channel, type Device, type LifecycleStage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MultiSelect } from "@/components/ui/multi-select";
import { RotateCcw } from "lucide-react";

const PRESETS: DatePreset[] = ["today", "7d", "30d", "90d", "this_month", "last_month", "this_quarter", "this_year", "custom"];
const DEVICE_LABELS: Record<Device, string> = { desktop: "Desktop", mobile: "Mobile", tablet: "Tablet" };
const LIFECYCLE_LABELS: Record<LifecycleStage, string> = {
  subscriber: "Subscriber",
  lead: "Lead",
  mql: "Marketing Qualified",
  sql: "Sales Qualified",
  opportunity: "Opportunity",
  customer: "Customer",
};

export function FilterBar() {
  const dataset = useDataset();
  const filters = useFilters();
  const setPreset = useFilterStore((s) => s.setPreset);
  const toggleCompare = useFilterStore((s) => s.toggleCompare);
  const setMulti = useFilterStore((s) => s.setMulti);
  const reset = useFilterStore((s) => s.reset);

  const channelOptions = useMemo(
    () => (Object.keys(CHANNEL_LABELS) as Channel[]).map((c) => ({ value: c, label: CHANNEL_LABELS[c] })),
    []
  );
  const campaignOptions = useMemo(
    () => dataset.campaigns.map((c) => ({ value: c.id, label: c.name })),
    [dataset.campaigns]
  );
  const programmeOptions = useMemo(
    () => dataset.programmes.map((p) => ({ value: p.id, label: p.name })),
    [dataset.programmes]
  );
  const landingPageOptions = useMemo(
    () => dataset.landingPages.map((l) => ({ value: l.id, label: l.name })),
    [dataset.landingPages]
  );
  const countryOptions = useMemo(() => {
    const set = new Set(dataset.sessions.map((s) => s.country));
    return Array.from(set)
      .sort()
      .map((c) => ({ value: c, label: c }));
  }, [dataset.sessions]);
  const deviceOptions = useMemo(
    () => (["desktop", "mobile", "tablet"] as Device[]).map((d) => ({ value: d, label: DEVICE_LABELS[d] })),
    []
  );
  const lifecycleOptions = useMemo(
    () => LIFECYCLE_ORDER.map((s) => ({ value: s, label: LIFECYCLE_LABELS[s] })),
    []
  );

  return (
    <div className="sticky top-0 z-40 border-b border-border bg-page/95 backdrop-blur">
      <div className="flex flex-wrap items-center gap-1 border-b border-border px-4 py-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            onClick={() => setPreset(dataset, p)}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium text-ink-secondary hover:bg-surface-raised hover:text-ink-primary",
              filters.preset === p && "bg-accent text-accent-ink hover:bg-accent hover:text-accent-ink"
            )}
          >
            {DATE_PRESET_LABELS[p]}
          </button>
        ))}
        <span className="mx-1 text-xs text-ink-muted tabular-nums">
          {filters.from} → {filters.to}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-ink-secondary">
            <input type="checkbox" checked={filters.comparePrevPeriod} onChange={toggleCompare} className="accent-[var(--accent)]" />
            Compare to previous period
          </label>
          <button
            onClick={() => reset(dataset)}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-muted hover:bg-surface-raised hover:text-ink-primary"
            title="Reset all filters"
          >
            <RotateCcw size={12} /> Reset
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 px-4 py-2">
        <MultiSelect label="Channel" options={channelOptions} selected={filters.channels} onChange={(v) => setMulti("channels", v as Channel[])} />
        <MultiSelect label="Campaign" options={campaignOptions} selected={filters.campaignIds} onChange={(v) => setMulti("campaignIds", v)} />
        <MultiSelect label="Programme" options={programmeOptions} selected={filters.programmeIds} onChange={(v) => setMulti("programmeIds", v)} />
        <MultiSelect
          label="Lead Source"
          options={channelOptions}
          selected={filters.leadSources}
          onChange={(v) => setMulti("leadSources", v as Channel[])}
        />
        <MultiSelect label="Landing Page" options={landingPageOptions} selected={filters.landingPageIds} onChange={(v) => setMulti("landingPageIds", v)} />
        <MultiSelect label="Device" options={deviceOptions} selected={filters.devices} onChange={(v) => setMulti("devices", v as Device[])} />
        <MultiSelect label="Geography" options={countryOptions} selected={filters.countries} onChange={(v) => setMulti("countries", v)} />
        <MultiSelect
          label="Lifecycle Stage"
          options={lifecycleOptions}
          selected={filters.lifecycleStages}
          onChange={(v) => setMulti("lifecycleStages", v as LifecycleStage[])}
        />
      </div>
    </div>
  );
}
