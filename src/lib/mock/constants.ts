import type { Campaign, FormDef, LandingPage, Programme } from "../types";

export const PROGRAMMES: Programme[] = [
  { id: "prog_mba", name: "MBA" },
  { id: "prog_ba", name: "Business Analytics" },
  { id: "prog_cs", name: "Computer Science" },
  { id: "prog_ds", name: "Data Science" },
  { id: "prog_eng", name: "Engineering Management" },
  { id: "prog_dm", name: "Digital Marketing" },
];

export const LANDING_PAGES: LandingPage[] = [
  { id: "lp_home", path: "/", name: "Homepage", programmeId: null },
  { id: "lp_mba", path: "/programmes/mba", name: "MBA Programme Page", programmeId: "prog_mba" },
  { id: "lp_ba", path: "/programmes/business-analytics", name: "Business Analytics Programme Page", programmeId: "prog_ba" },
  { id: "lp_cs", path: "/programmes/computer-science", name: "Computer Science Programme Page", programmeId: "prog_cs" },
  { id: "lp_ds", path: "/programmes/data-science", name: "Data Science Programme Page", programmeId: "prog_ds" },
  { id: "lp_eng", path: "/programmes/engineering-management", name: "Engineering Management Programme Page", programmeId: "prog_eng" },
  { id: "lp_dm", path: "/programmes/digital-marketing", name: "Digital Marketing Programme Page", programmeId: "prog_dm" },
  { id: "lp_info", path: "/request-information", name: "Request Information", programmeId: null },
  { id: "lp_webinar", path: "/events/webinar", name: "Webinar Landing Page", programmeId: null },
  { id: "lp_about", path: "/about", name: "About Us", programmeId: null },
];

export const FORMS: FormDef[] = [
  { id: "form_info", name: "Request Information", landingPageId: "lp_info", programmeId: null },
  { id: "form_mba_apply", name: "MBA Apply Now", landingPageId: "lp_mba", programmeId: "prog_mba" },
  { id: "form_mba_brochure", name: "MBA Download Brochure", landingPageId: "lp_mba", programmeId: "prog_mba" },
  { id: "form_ba_apply", name: "Business Analytics Apply Now", landingPageId: "lp_ba", programmeId: "prog_ba" },
  { id: "form_cs_apply", name: "Computer Science Apply Now", landingPageId: "lp_cs", programmeId: "prog_cs" },
  { id: "form_ds_apply", name: "Data Science Apply Now", landingPageId: "lp_ds", programmeId: "prog_ds" },
  { id: "form_eng_apply", name: "Engineering Management Apply Now", landingPageId: "lp_eng", programmeId: "prog_eng" },
  { id: "form_dm_apply", name: "Digital Marketing Apply Now", landingPageId: "lp_dm", programmeId: "prog_dm" },
  { id: "form_webinar", name: "Webinar Signup", landingPageId: "lp_webinar", programmeId: null },
  { id: "form_newsletter", name: "Newsletter Signup", landingPageId: "lp_home", programmeId: null },
  { id: "form_contact_sales", name: "Book a Call", landingPageId: "lp_about", programmeId: null },
];

const PROGRAMME_LANDING_PAGE: Record<string, string> = {
  prog_mba: "lp_mba",
  prog_ba: "lp_ba",
  prog_cs: "lp_cs",
  prog_ds: "lp_ds",
  prog_eng: "lp_eng",
  prog_dm: "lp_dm",
};

export function landingPageForProgramme(programmeId: string): string {
  return PROGRAMME_LANDING_PAGE[programmeId] ?? "lp_home";
}

// Paid-channel campaigns — one wave per programme per channel, staggered so the
// dataset has genuine campaign start/end variety rather than everything running
// the whole period.
export const CAMPAIGNS: Campaign[] = [
  { id: "camp_ga_mba", name: "Google Search - MBA Enrolment", channel: "google_ads", programmeId: "prog_mba", startDate: "2025-05-01", endDate: null },
  { id: "camp_ga_ba", name: "Google Search - Business Analytics", channel: "google_ads", programmeId: "prog_ba", startDate: "2025-05-01", endDate: null },
  { id: "camp_ga_ds", name: "Google Search - Data Science", channel: "google_ads", programmeId: "prog_ds", startDate: "2025-07-01", endDate: null },
  { id: "camp_ga_brand", name: "Google Search - Brand", channel: "google_ads", programmeId: null, startDate: "2025-05-01", endDate: null },
  { id: "camp_meta_mba", name: "Meta - MBA Lead Gen", channel: "meta", programmeId: "prog_mba", startDate: "2025-05-01", endDate: null },
  { id: "camp_meta_dm", name: "Meta - Digital Marketing Awareness", channel: "meta", programmeId: "prog_dm", startDate: "2025-06-01", endDate: null },
  { id: "camp_meta_retarget", name: "Meta - Site Retargeting", channel: "meta", programmeId: null, startDate: "2025-05-01", endDate: null },
  { id: "camp_li_mba", name: "LinkedIn - MBA Executive Audience", channel: "linkedin", programmeId: "prog_mba", startDate: "2025-05-01", endDate: null },
  { id: "camp_li_eng", name: "LinkedIn - Engineering Management", channel: "linkedin", programmeId: "prog_eng", startDate: "2025-08-01", endDate: null },
  { id: "camp_li_cs", name: "LinkedIn - Computer Science Talent", channel: "linkedin", programmeId: "prog_cs", startDate: "2025-05-01", endDate: null },
  { id: "camp_email_nurture", name: "Email - Lead Nurture Sequence", channel: "email", programmeId: null, startDate: "2025-05-01", endDate: null },
  { id: "camp_email_webinar", name: "Email - Webinar Promotion", channel: "email", programmeId: null, startDate: "2025-06-15", endDate: null },
  { id: "camp_email_reengage", name: "Email - Re-engagement", channel: "email", programmeId: null, startDate: "2025-09-01", endDate: null },
];

export const COUNTRIES = [
  ["United Kingdom", 0.28],
  ["Germany", 0.16],
  ["United States", 0.14],
  ["Ireland", 0.09],
  ["Netherlands", 0.08],
  ["France", 0.07],
  ["United Arab Emirates", 0.06],
  ["Nigeria", 0.05],
  ["India", 0.04],
  ["Australia", 0.03],
] as const;
