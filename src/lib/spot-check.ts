import { createHash } from "node:crypto";

// Parent-link spot-check sample (AC-M5-07): per approval day, 10% of new links, at least
// one. The choice is stable (ordered by a hash of the id), so every moderator sees the
// same sample for a day. Pure.

export const SPOT_CHECK_RATE = 0.1;

export type Approved = { id: string; approvedAt: string };

const dayOf = (iso: string) => iso.slice(0, 10);
const rank = (id: string) => createHash("sha256").update(id).digest("hex");

export function spotCheckSample<T extends Approved>(links: T[], rate = SPOT_CHECK_RATE): T[] {
  const byDay = new Map<string, T[]>();
  for (const l of links) byDay.set(dayOf(l.approvedAt), [...(byDay.get(dayOf(l.approvedAt)) ?? []), l]);
  const out: T[] = [];
  for (const day of [...byDay.keys()].sort().reverse()) {
    const list = byDay.get(day)!.sort((a, b) => (rank(a.id) < rank(b.id) ? -1 : 1));
    out.push(...list.slice(0, Math.max(1, Math.ceil(list.length * rate))));
  }
  return out;
}
