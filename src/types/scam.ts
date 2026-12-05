// Scam check and scam report shapes (spec features M3, AC-M3-09..14).
export type ScamType = "fake_listing" | "non_delivery" | "fake_payment" | "impersonation" | "other";

/** One public, upheld entry: never reporter, phone, evidence or description. */
export type ScamMatch = {
  id: string;
  username: string | null;
  type: ScamType;
  date: string | null;
  decisionSummary: string | null;
  response: string | null;
  isDemo: boolean;
};

export type ScamCheckResult = { matches: ScamMatch[]; disclaimer: string };

export type ScamQueueItem = {
  id: string;
  subjectKind: "username" | "phone" | "profile";
  subjectHandle: string | null;
  scamType: ScamType;
  description: string;
  status: "open" | "upheld" | "dismissed";
  createdAt: string;
  evidenceUrls: string[];
  isOwn: boolean;
};

export type ScamResponseItem = { id: string; reportId: string; kind: "response" | "appeal"; body: string; createdAt: string };
