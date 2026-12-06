// Current version of each consent text (spec 6.1). Bump a version when its wording changes;
// the new value is logged with every new consent row. Wording is pending legal review (OI-4).
export const CONSENT_KINDS = [
  "terms",
  "privacy",
  "cross_border",
  "id_verification",
  "guardian",
  "scam_report",
  "outlet_application",
  "waitlist",
] as const;

export type ConsentKind = (typeof CONSENT_KINDS)[number];

export const CONSENT_VERSIONS: Record<ConsentKind, string> = {
  terms: "2026-12-draft",
  privacy: "2026-12-draft",
  cross_border: "2026-12-draft-2", // M6: lists Vercel Analytics
  id_verification: "2026-12-draft",
  guardian: "2026-12-draft",
  scam_report: "2026-12-draft",
  outlet_application: "2026-12-draft",
  waitlist: "2026-12-draft",
};

/** Consents logged at registration, in form order. */
export const SIGNUP_CONSENTS = ["terms", "privacy", "cross_border"] as const satisfies readonly ConsentKind[];

export type SignupConsent = (typeof SIGNUP_CONSENTS)[number];
