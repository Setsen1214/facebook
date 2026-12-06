// Demo clear (AC-M6-20). Usage: npm run seed:demo:clear
// Deletes every `is_demo = true` row, the rows that hang off demo users (cascades), likes on
// demo posts and comments, demo rater clusters, demo storage objects and the `@demo.invalid`
// auth users. Non-demo rows are untouched. Idempotent: a second run reports 0.
import { checkSeedAllowed } from "./lib/guard.ts";
import { must, seedDb, type SeedDb } from "./lib/client.ts";
import { countDemo, DEMO_TABLES, totalDemo } from "./lib/counts.ts";
import { clearDemoStorage } from "./lib/clear-storage.ts";
import { clearDemoAuth, demoAuthIds } from "./lib/clear-auth.ts";
import { setDemoFlag } from "./lib/demo-flag.ts";

type Env = Record<string, string | undefined>;
type Log = (line: string) => void;
export type ClearResult = { rows: number; files: number; accounts: number };

async function idsOf(db: SeedDb, table: string, col = "id"): Promise<string[]> {
  const rows = must(await db.from(table).select(col).eq("is_demo", true), `select ${table}`) as unknown as Record<string, string>[];
  return rows.map((r) => r[col]!);
}

async function deleteIn(db: SeedDb, table: string, col: string, ids: string[]): Promise<void> {
  for (let i = 0; i < ids.length; i += 100) {
    const { error } = await db.from(table).delete().in(col, ids.slice(i, i + 100));
    if (error) throw new Error(`delete ${table}: ${error.message}`);
  }
}

export async function clearDemo(db: SeedDb): Promise<ClearResult> {
  const rows = totalDemo(await countDemo(db));
  const users = [...new Set([...(await idsOf(db, "profiles")), ...(await demoAuthIds(db))])];
  const files = await clearDemoStorage(db, users);
  await deleteIn(db, "likes", "target_id", [...(await idsOf(db, "posts")), ...(await idsOf(db, "comments"))]);
  await deleteIn(db, "note_rater_clusters", "rater_id", users);
  for (const t of DEMO_TABLES) {
    const { error } = await db.from(t).delete().eq("is_demo", true);
    if (error) throw new Error(`delete ${t}: ${error.message}`);
  }
  const accounts = await clearDemoAuth(db, await demoAuthIds(db));
  const left = totalDemo(await countDemo(db));
  if (left > 0) throw new Error(`${left} demo rows left`);
  await setDemoFlag(db, false);
  return { rows, files, accounts };
}

/** Returns the process exit code. */
export async function runClear(env: Env, argv: readonly string[], log: Log = console.log, client?: SeedDb): Promise<number> {
  const guard = checkSeedAllowed(env, argv);
  if (!guard.ok) {
    log(`seed-demo-clear: refused (${guard.reason})`);
    return 1;
  }
  const r = await clearDemo(client ?? seedDb(env));
  log(`seed-demo-clear: removed ${r.rows} demo rows, ${r.files} storage objects, ${r.accounts} demo accounts.`);
  return 0;
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  runClear(process.env, process.argv.slice(2)).then((code) => process.exit(code), (e: unknown) => {
    console.error(`seed-demo-clear: failed (${e instanceof Error ? e.message : "unknown"})`);
    process.exit(1);
  });
}
