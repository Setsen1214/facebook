#!/usr/bin/env node
// RLS coverage report (AC-M6-06, AC-X-01). Lists every table in `public` with the RLS test
// files that name it, and fails when a table has no test file or lacks forced RLS.
// Tables come from the local stack (pg-meta, service role from env or `supabase status`).
// Usage: node scripts/rls-coverage.mjs [--dir tests/rls] [--tables a,b,c]  (--tables: offline)
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** True when `src` names `table` as a quoted string, a member or a whole word. */
export function mentions(src, table) {
  return new RegExp(`["'\`]${table}["'\`.:]|\\b${table}\\b`).test(src);
}

/** [{ table, files }] for each table; `files` = test file names that mention it. */
export function coverage(tables, files) {
  return tables.map((table) => ({ table, files: files.filter((f) => mentions(f.src, table)).map((f) => f.name) }));
}

function arg(name) {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
}

function stack() {
  const env = process.env;
  if (env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) return { url: env.NEXT_PUBLIC_SUPABASE_URL, key: env.SUPABASE_SERVICE_ROLE_KEY };
  const text = execFileSync("supabase", ["status", "-o", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const s = JSON.parse(text.slice(text.indexOf("{")));
  return { url: s.API_URL, key: s.SERVICE_ROLE_KEY };
}

async function dbTables() {
  const { url, key } = stack();
  const query = `select c.relname as name, c.relrowsecurity and c.relforcerowsecurity as forced
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') order by 1`;
  const res = await fetch(`${url}/pg/query`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: key, authorization: `Bearer ${key}` },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error(`pg-meta query failed (${res.status})`);
  return res.json();
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const dir = arg("--dir") ?? join("tests", "rls");
  const listed = arg("--tables");
  const tables = listed ? listed.split(",").map((name) => ({ name, forced: true })) : await dbTables();
  const files = readdirSync(dir).filter((f) => f.endsWith(".rls.test.ts")).map((name) => ({ name, src: readFileSync(join(dir, name), "utf8") }));
  const report = coverage(tables.map((t) => t.name), files);
  for (const r of report) console.log(`${r.table}: ${r.files.length ? r.files.join(", ") : "NO TEST FILE"}`);
  const missing = report.filter((r) => r.files.length === 0).map((r) => r.table);
  const unforced = tables.filter((t) => !t.forced).map((t) => t.name);
  if (unforced.length) console.error(`rls-coverage: RLS not enabled and forced on: ${unforced.join(", ")}`);
  if (missing.length) console.error(`rls-coverage: no RLS test file for: ${missing.join(", ")}`);
  if (missing.length || unforced.length) process.exit(1);
  console.log(`rls-coverage: ${report.length} table(s) covered by ${files.length} test file(s).`);
}
