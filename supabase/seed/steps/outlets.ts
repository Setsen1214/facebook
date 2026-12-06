// Demo seed step: 5 invented, approved outlets, each owned by a demo user (AC-M6-15).
import { insertMany } from "../lib/client.ts";
import type { SeedCtx } from "../lib/context.ts";
import { OUTLETS } from "../data/news-mn.ts";
import { daysAgo } from "../lib/text-mn.ts";

export type DemoOutlet = { id: string; ownerId: string };

export async function seedOutlets(ctx: SeedCtx): Promise<DemoOutlet[]> {
  const owners = ctx.users.slice(25, 30);
  const rows = OUTLETS.map((o, i) => ({
    name: o.name, slug: o.slug, description: o.description, status: "approved",
    applicant_id: owners[i]!.id, decided_at: daysAgo(50), decision_reason: null, is_demo: true, created_at: daysAgo(55),
  }));
  const made = await insertMany<{ id: string; applicant_id: string }>(ctx.db, "outlets", rows, "id, applicant_id");
  await insertMany(ctx.db, "outlet_members", made.map((o) => ({ outlet_id: o.id, user_id: o.applicant_id, role: "owner" })));
  ctx.log(`seed-demo: outlets ${made.length}`);
  return made.map((o) => ({ id: o.id, ownerId: o.applicant_id }));
}
