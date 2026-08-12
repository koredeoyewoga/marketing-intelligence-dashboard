"use client";

import { create } from "zustand";
import type { Dataset } from "@/lib/types";
import type { DatePreset, FilterState } from "@/lib/filters";
import { defaultFilterState, resolvePreset } from "@/lib/filters";

interface FilterStore {
  filters: FilterState;
  initFromDataset: (dataset: Dataset) => void;
  setPreset: (dataset: Dataset, preset: DatePreset) => void;
  setCustomRange: (from: string, to: string) => void;
  toggleCompare: () => void;
  setMulti: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  reset: (dataset: Dataset) => void;
}

export const useFilterStore = create<FilterStore>((set, get) => ({
  filters: {
    preset: "30d",
    from: "",
    to: "",
    comparePrevPeriod: true,
    channels: [],
    campaignIds: [],
    programmeIds: [],
    leadSources: [],
    landingPageIds: [],
    devices: [],
    countries: [],
    lifecycleStages: [],
  },
  initFromDataset: (dataset) => {
    if (get().filters.from) return; // already initialized
    set({ filters: defaultFilterState(dataset) });
  },
  setPreset: (dataset, preset) => {
    const { from, to } = resolvePreset(preset, dataset.rangeEnd);
    set((s) => ({ filters: { ...s.filters, preset, from, to } }));
  },
  setCustomRange: (from, to) => {
    set((s) => ({ filters: { ...s.filters, preset: "custom", from, to } }));
  },
  toggleCompare: () => set((s) => ({ filters: { ...s.filters, comparePrevPeriod: !s.filters.comparePrevPeriod } })),
  setMulti: (key, value) => set((s) => ({ filters: { ...s.filters, [key]: value } })),
  reset: (dataset) => set({ filters: defaultFilterState(dataset) }),
}));
