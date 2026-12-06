// Demo seed step: 30 verified Main adults (AC-M6-15). Each gets a banned `@demo.invalid`
// auth account, `is_demo = true` on the profile, a generated avatar, a verified row, a few
// follows between demo users and seeded activity days (all `is_demo`, AC-M6-22).
import { createDemoUser, insertMany, must } from "../lib/client.ts";
import type { DemoUser, SeedCtx } from "../lib/context.ts";
import { uploadPng } from "../lib/images.ts";
import { ADULT_NAMES, BIOS, birthdateForAge, CITIES, daysAgo, int, pick, sample } from "../lib/text-mn.ts";

export async function seedUsers(ctx: SeedCtx): Promise<void> {
  const { db, r } = ctx;
  for (const [i, name] of ADULT_NAMES.entries()) {
    const key = `u${String(i + 1).padStart(2, "0")}`;
    const id = await createDemoUser(db, key, name, birthdateForAge(i === ADULT_NAMES.length - 1 ? 42 : int(r, 19, 58)));
    const city = pick(r, CITIES);
    const avatar = await uploadPng(db.storage, "avatars", `${id}/${crypto.randomUUID()}.png`, i);
    must(await db.from("profiles").update({
      is_demo: true, handle: `demo.${key}`, bio: pick(r, BIOS), city, avatar_path: avatar,
      created_at: daysAgo(int(r, 40, 200)),
    }).eq("id", id).select("id"), `profile ${key}`);
    must(await db.from("verifications").upsert({
      user_id: id, verified: true, verified_at: daysAgo(30), method: "manual_id", locked: false,
    }).select("user_id"), `verify ${key}`);
    ctx.users.push({ id, key, name, city } satisfies DemoUser);
  }
  const follows = ctx.users.flatMap((u) =>
    sample(r, ctx.users.filter((o) => o.id !== u.id), 5).map((o) => ({ follower_id: u.id, followee_id: o.id })));
  await insertMany(db, "follows", follows, "follower_id");
  const today = new Date().toISOString().slice(0, 10);
  const days = ctx.users.flatMap((u) => [1, 2, 3, 7].map((d) => ({
    user_id: u.id, is_demo: true, day: new Date(Date.parse(today) - d * 86_400_000).toISOString().slice(0, 10),
  })));
  await insertMany(db, "user_activity_days", days, "user_id");
  ctx.log(`seed-demo: users ${ctx.users.length}, follows ${follows.length}, activity days ${days.length}`);
}
