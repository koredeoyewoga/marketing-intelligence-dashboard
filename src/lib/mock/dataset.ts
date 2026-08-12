import type { Dataset } from "../types";
import { generateDataset } from "./generate";

// Cached across Next.js dev-server HMR reloads (module-scope state gets reset
// on every edit otherwise, which would make numbers wobble on save).
const globalForDataset = globalThis as unknown as { __mockDataset?: Dataset };

export function getMockDataset(): Dataset {
  if (!globalForDataset.__mockDataset) {
    globalForDataset.__mockDataset = generateDataset();
  }
  return globalForDataset.__mockDataset;
}
