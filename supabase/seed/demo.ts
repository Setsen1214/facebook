// Demo seed (Part 10, AC-M6-15..22). Usage: npm run seed:demo
// Creates invented Mongolian demo data with `is_demo = true` against the Supabase project in
// NEXT_PUBLIC_SUPABASE_URL (service role, whitelisted seed script, spec 4.3). Refuses to
// double-seed (AC-M6-21) and to run in production without --force and the confirm var.
// Never prints emails, passwords or keys. Undo with: npm run seed:demo:clear
import { checkSeedAllowed } from "./lib/guard.ts";
import { seedDb, type SeedDb } from "./lib/client.ts";
import { setDemoFlag } from "./lib/demo-flag.ts";
import type { SeedCtx } from "./lib/context.ts";
import { checkCounts, countDemo, totalDemo } from "./lib/counts.ts";
import { rng } from "./lib/text-mn.ts";
import { seedUsers } from "./steps/users.ts";
import { seedBusinesses } from "./steps/businesses.ts";
import { seedPosts } from "./steps/posts.ts";
import { seedCommentsLikes } from "./steps/comments-likes.ts";
import { seedListings } from "./steps/listings.ts";
import { seedScam } from "./steps/scam.ts";
import { seedOutlets } from "./steps/outlets.ts";
import { seedArticles } from "./steps/articles.ts";
import { seedNotes } from "./steps/notes.ts";
import { seedTeenUsers } from "./steps/teen-users.ts";
import { seedTeenContent } from "./steps/teen.ts";

type Env = Record<string, string | undefined>;
type Log = (line: string) => void;

async function seedAll(ctx: SeedCtx): Promise<void> {
  await seedUsers(ctx);
  await seedBusinesses(ctx);
  await seedPosts(ctx);
  await seedCommentsLikes(ctx);
  await seedListings(ctx);
  await seedScam(ctx);
  const outlets = await seedOutlets(ctx);
  await seedNotes(ctx, await seedArticles(ctx, outlets));
  await seedTeenUsers(ctx);
  await seedTeenContent(ctx);
}

/** Returns the process exit code. */
export async function runSeed(env: Env, argv: readonly string[], log: Log = console.log, client?: SeedDb): Promise<number> {
  const guard = checkSeedAllowed(env, argv);
  if (!guard.ok) {
    log(`seed-demo: refused (${guard.reason})`);
    return 1;
  }
  const db = client ?? seedDb(env);
  const before = await countDemo(db);
  if (totalDemo(before) > 0) {
    log(`seed-demo: demo data already present (${totalDemo(before)} rows); nothing to do. Run seed:demo:clear to reseed.`);
    return checkCounts(before).ok ? 0 : 1;
  }
  const ctx: SeedCtx = { db, log, r: rng(20270211), users: [], businesses: [], posts: [], teens: [], parentId: null };
  try {
    await seedAll(ctx);
    await setDemoFlag(db, true);
  } catch (e) {
    log(`seed-demo: failed (${e instanceof Error ? e.message : "unknown"}). Run seed:demo:clear, then retry.`);
    return 1;
  }
  const check = checkCounts(await countDemo(db));
  for (const line of check.lines) log(`seed-demo: count ${line}`);
  log(check.ok ? "seed-demo: done." : "seed-demo: count check FAILED.");
  return check.ok ? 0 : 1;
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  runSeed(process.env, process.argv.slice(2)).then((code) => process.exit(code), (e: unknown) => {
    console.error(`seed-demo: failed (${e instanceof Error ? e.message : "unknown"})`);
    process.exit(1);
  });
}
