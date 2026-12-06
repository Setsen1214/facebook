// Demo seed step: a few scam reports by demo users about invented usernames, three of them
// upheld (shown by `scam_public`), each with one generated evidence image. AC-M6-15.
import { insertMany } from "../lib/client.ts";
import type { SeedCtx } from "../lib/context.ts";
import { uploadPng } from "../lib/images.ts";
import { SCAM_DECISION, SCAM_DISMISSED, SCAM_REPORTS } from "../data/market-mn.ts";
import { daysAgo } from "../lib/text-mn.ts";

export async function seedScam(ctx: SeedCtx): Promise<void> {
  const { db } = ctx;
  const rows = SCAM_REPORTS.map((s, i) => ({
    reporter_id: ctx.users[20 + i]!.id, subject_kind: "username", subject_username: s.username, scam_type: s.type,
    description: s.text, status: s.status, is_demo: true, created_at: daysAgo(20 - i),
    decided_at: s.status === "open" ? null : daysAgo(15 - i),
    decision_reason: s.status === "upheld" ? SCAM_DECISION : s.status === "dismissed" ? SCAM_DISMISSED : null,
  }));
  const made = await insertMany(db, "scam_reports", rows);
  const evidence = [];
  for (const [i, rep] of made.entries()) {
    const path = await uploadPng(db.storage, "scam-evidence", `${rep.id}/${crypto.randomUUID()}.png`, 300 + i);
    evidence.push({ report_id: rep.id, path });
  }
  await insertMany(db, "scam_evidence", evidence);
  ctx.log(`seed-demo: scam reports ${made.length} (upheld ${rows.filter((x) => x.status === "upheld").length})`);
}
