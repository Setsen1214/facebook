import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sql } from "./harness/admin";

// Security review (AC-M6-06, AC-X-01): every table in `public` has row level security
// enabled AND forced (the table owner is bound too), and at least one RLS test file names
// it. New tables fail this test until they are covered.
type T = { name: string; rls: boolean; forced: boolean };
const DIR = "tests/rls";
const files = readdirSync(DIR).filter((f) => f.endsWith(".rls.test.ts")).map((f) => readFileSync(`${DIR}/${f}`, "utf8"));
const mentioned = (table: string) => files.some((src) => new RegExp(`["'\`]${table}["'\`.:]|\\b${table}\\b`).test(src));

async function tables(): Promise<T[]> {
  return sql<T>(`select c.relname as name, c.relrowsecurity as rls, c.relforcerowsecurity as forced
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') order by 1`);
}

describe("RLS coverage", () => {
  it("every public table has RLS enabled and forced", async () => {
    const all = await tables();
    expect(all.length).toBeGreaterThan(50);
    expect(all.filter((t) => !t.rls || !t.forced).map((t) => t.name)).toEqual([]);
  });

  it("every public table is named in at least one RLS test file", async () => {
    const missing = (await tables()).map((t) => t.name).filter((n) => !mentioned(n));
    expect(missing).toEqual([]);
  });
});
