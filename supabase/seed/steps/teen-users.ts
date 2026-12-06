// Demo seed step: 8 teen accounts (ages 14-15) and approved links to one demo parent.
// The global `teen_space` flag is never touched (review fix M5): each demo teen email is
// pre-registered with seed_allow_teen (service role only), which lets exactly that one
// signup into the teen space, so real 13-15 signups stay closed while seeding. Each teen is
// marked `is_demo` right after signup, so it uses at most one teen-cap slot at a time.
import { createDemoUser, demoEmail, insertMany, must } from "../lib/client.ts";
import type { SeedCtx } from "../lib/context.ts";
import { HOBBIES } from "../data/teen-mn.ts";
import { birthdateForAge, daysAgo, TEEN_NAMES } from "../lib/text-mn.ts";

async function allowTeen(ctx: SeedCtx, key: string): Promise<void> {
  const { error } = await ctx.db.rpc("seed_allow_teen", { p_email: demoEmail(key) });
  if (error) throw new Error(`seed allow teen ${key}: ${error.message}`);
}

async function assertTeenRoom(ctx: SeedCtx): Promise<void> {
  const cap = must(await ctx.db.from("teen_signup_state").select("cap").single(), "teen cap") as { cap: number };
  const n = must(await ctx.db.rpc("teen_active_count"), "teen count") as number;
  if (n >= cap.cap) throw new Error("teen signup cap reached: no room for demo teens");
}

export async function seedTeenUsers(ctx: SeedCtx): Promise<void> {
  const { db } = ctx;
  for (const [i, name] of TEEN_NAMES.entries()) {
    await assertTeenRoom(ctx);
    const key = `t${String(i + 1).padStart(2, "0")}`;
    await allowTeen(ctx, key);
    const id = await createDemoUser(db, key, name, birthdateForAge(14 + (i % 2)));
    must(await db.from("profiles").update({ is_demo: true, handle: `demo.${key}` }).eq("id", id).select("id"), `teen ${key}`);
    must(await db.from("teen_profiles").update({ is_demo: true, hobbies: [...HOBBIES[i]!] }).eq("user_id", id).select("user_id"), `teen profile ${key}`);
    ctx.teens.push({ id, key, name, city: "" });
  }
  const parent = ctx.users[ctx.users.length - 1]!;
  ctx.parentId = parent.id;
  const at = daysAgo(30);
  await insertMany(db, "parent_links", ctx.teens.map((t) => ({
    teen_id: t.id, parent_id: parent.id, status: "approved", birthdate_attested: true,
    approved_at: at, decided_at: at, is_demo: true,
  })));
  for (const t of ctx.teens) {
    must(await db.from("teen_profiles").update({ approved_at: at }).eq("user_id", t.id).select("user_id"), "teen approve");
  }
  ctx.log(`seed-demo: teens ${ctx.teens.length}, linked parent 1`);
}
