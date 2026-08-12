"use client";

import { useDataset } from "@/components/providers/dataset-provider";
import { useFilterStore } from "./filter-store";
import { defaultFilterState, type FilterState } from "@/lib/filters";

/** Filters, guaranteed to have a resolved date range (dataset is always ready by the time this renders). */
export function useFilters(): FilterState {
  const dataset = useDataset();
  const filters = useFilterStore((s) => s.filters);
  if (!filters.from) {
    // First paint before the provider's init call has flowed through the store subscription.
    return defaultFilterState(dataset);
  }
  return filters;
}
