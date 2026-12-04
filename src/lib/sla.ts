// Queue age and SLA breach (AC-M1-43; reused by report queues in M2, AC-M2-20).

export const VERIFICATION_SLA_HOURS = 48;
const HOUR_MS = 3_600_000;

/** Whole hours between `since` and `now` (never negative). */
export function ageHours(since: string | Date, now: Date = new Date()): number {
  const t = typeof since === "string" ? Date.parse(since) : since.getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.floor((now.getTime() - t) / HOUR_MS));
}

/** True when the item has waited longer than the SLA. */
export function isOverdue(since: string | Date, now: Date = new Date(), slaHours = VERIFICATION_SLA_HOURS): boolean {
  const t = typeof since === "string" ? Date.parse(since) : since.getTime();
  return !Number.isNaN(t) && now.getTime() - t > slaHours * HOUR_MS;
}

/** Age split into days and hours for display. */
export function ageParts(since: string | Date, now: Date = new Date()): { days: number; hours: number } {
  const h = ageHours(since, now);
  return { days: Math.floor(h / 24), hours: h % 24 };
}

/** Oldest first (queue order). */
export function oldestFirst<T extends { submittedAt: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt));
}
