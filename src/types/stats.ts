// Public growth stats (spec features API `/api/stats`, AC-M1-26).
export type SourceCount = { label: string; count: number };

export type PublicStats = {
  users: number;
  verified: number;
  waitlist: number;
  perSource: SourceCount[];
  updatedAt: string;
};
