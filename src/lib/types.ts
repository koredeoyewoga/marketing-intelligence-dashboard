// Core reporting data model.
//
// This models the entities section 16 of the brief calls for (Contact, Marketing
// Activity, Conversion) plus the supporting dimension tables every report joins
// against. Ad platforms report daily aggregates (that's what their APIs give you),
// HubSpot reports individual records — so the shapes below mirror that split on
// purpose rather than flattening everything into one row shape.

export type Channel =
  | "google_ads"
  | "meta"
  | "linkedin"
  | "organic"
  | "direct"
  | "referral"
  | "email"
  | "other";

export const PAID_CHANNELS: Channel[] = ["google_ads", "meta", "linkedin"];

export type Device = "desktop" | "mobile" | "tablet";

export type LifecycleStage =
  | "subscriber"
  | "lead"
  | "mql"
  | "sql"
  | "opportunity"
  | "customer";

export const LIFECYCLE_ORDER: LifecycleStage[] = [
  "subscriber",
  "lead",
  "mql",
  "sql",
  "opportunity",
  "customer",
];

export interface Programme {
  id: string;
  name: string;
}

export interface Campaign {
  id: string;
  name: string;
  channel: Channel;
  programmeId: string | null;
  startDate: string; // ISO date
  endDate: string | null;
}

export interface LandingPage {
  id: string;
  path: string;
  name: string;
  programmeId: string | null;
}

export interface FormDef {
  id: string;
  name: string;
  landingPageId: string;
  programmeId: string | null;
}

/** One row per day x channel x campaign, as an ad platform API would return. */
export interface AdSpendDaily {
  date: string; // ISO date
  channel: Channel;
  campaignId: string | null;
  spend: number;
  impressions: number;
  clicks: number;
}

/** One row per day x channel x campaign x landing page x device, GA4-style aggregate. */
export interface SessionDaily {
  date: string;
  channel: Channel;
  campaignId: string | null;
  landingPageId: string | null; // null = untracked / "(not set)"
  device: Device;
  country: string;
  sessions: number;
  engagedSessions: number;
  formViews: number;
}

export interface DataQualityFlags {
  missingUtm: boolean;
  unknownSource: boolean;
  missingLifecycleStage: boolean;
  unassigned: boolean;
  missingLandingPage: boolean;
  duplicateOf: string | null; // contact id this record duplicates, if any
}

/** A HubSpot contact record — the atomic unit for funnel/lead reporting. */
export interface Contact {
  id: string;
  email: string;
  createDate: string; // ISO date
  lifecycleStage: LifecycleStage | null;
  leadStatus: string | null;
  originalSource: Channel | "unknown";
  originalCampaignId: string | null;
  latestSource: Channel | "unknown";
  latestCampaignId: string | null;
  programmeId: string | null;
  landingPageId: string | null;
  formId: string | null;
  device: Device;
  country: string;
  qualifiedDate: string | null; // date it reached mql/sql
  flags: DataQualityFlags;
}

export interface Deal {
  id: string;
  contactId: string;
  stage: "open" | "won" | "lost";
  amount: number;
  createDate: string;
  closeDate: string | null;
}

export interface Dataset {
  generatedAt: string;
  rangeStart: string;
  rangeEnd: string;
  programmes: Programme[];
  campaigns: Campaign[];
  landingPages: LandingPage[];
  forms: FormDef[];
  adSpend: AdSpendDaily[];
  sessions: SessionDaily[];
  contacts: Contact[];
  deals: Deal[];
}

export const CHANNEL_LABELS: Record<Channel, string> = {
  google_ads: "Google Ads",
  meta: "Meta",
  linkedin: "LinkedIn",
  organic: "Organic",
  direct: "Direct",
  referral: "Referral",
  email: "Email",
  other: "Other",
};

/** Fixed categorical color-slot assignment — never reassigned by filters. */
export const CHANNEL_SERIES: Record<Channel, string> = {
  google_ads: "var(--series-1)",
  meta: "var(--series-2)",
  linkedin: "var(--series-3)",
  organic: "var(--series-4)",
  direct: "var(--series-5)",
  referral: "var(--series-6)",
  email: "var(--series-7)",
  other: "var(--series-8)",
};
