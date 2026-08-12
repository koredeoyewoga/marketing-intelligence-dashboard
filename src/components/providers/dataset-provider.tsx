"use client";

import { createContext, useContext, useEffect } from "react";
import type { Dataset } from "@/lib/types";
import { useFilterStore } from "@/store/filter-store";

const DatasetContext = createContext<Dataset | null>(null);

export function DatasetProvider({ dataset, children }: { dataset: Dataset; children: React.ReactNode }) {
  const initFromDataset = useFilterStore((s) => s.initFromDataset);

  useEffect(() => {
    initFromDataset(dataset);
  }, [dataset, initFromDataset]);

  return <DatasetContext.Provider value={dataset}>{children}</DatasetContext.Provider>;
}

export function useDataset(): Dataset {
  const ctx = useContext(DatasetContext);
  if (!ctx) throw new Error("useDataset must be used within DatasetProvider");
  return ctx;
}
