import type { Dataset } from "./types";
import { getMockDataset } from "./mock/dataset";

/**
 * The one seam between "where the numbers come from" and everything else in
 * this app. Every page reads data through this interface, never through the
 * mock generator directly.
 *
 * To go live: implement this interface against real HubSpot (contacts/deals/
 * forms), Google/Meta/LinkedIn Ads, and GA4 APIs — most likely fetching on a
 * schedule into a small database or cache, since none of those APIs are fast
 * or cheap enough to hit on every page load. Swap the export at the bottom of
 * this file; nothing in src/app or src/components needs to change, because
 * they all consume the same `Dataset` shape defined in types.ts.
 */
export interface MarketingDataSource {
  getFullDataset(): Promise<Dataset>;
}

class InMemoryMockDataSource implements MarketingDataSource {
  async getFullDataset(): Promise<Dataset> {
    return getMockDataset();
  }
}

export const dataSource: MarketingDataSource = new InMemoryMockDataSource();
