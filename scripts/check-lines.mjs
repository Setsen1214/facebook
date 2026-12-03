#!/usr/bin/env node
// Fails when a .ts/.tsx file or a supabase/migrations/*.sql file has 100+ non-blank lines.
// Usage: node scripts/check-lines.mjs [rootDir]
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

const LIMIT = 100;
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "out", "build", "coverage"]);
const SKIP_FILES = new Set(["database.types.ts"]);

function walk(dir, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name), out);
    } else if (/\.tsx?$/.test(entry.name) && !SKIP_FILES.has(entry.name)) {
      out.push(join(dir, entry.name));
    }
  }
  return out;
}

function migrations(root) {
  const dir = join(root, "supabase", "migrations");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".sql")).map((f) => join(dir, f));
}

export function countNonBlank(text) {
  return text.split(/\r?\n/).filter((line) => line.trim() !== "").length;
}

const root = process.argv[2] ?? process.cwd();
const files = [...walk(root, []), ...migrations(root)];
const bad = files
  .map((file) => ({ file, lines: countNonBlank(readFileSync(file, "utf8")) }))
  .filter((r) => r.lines >= LIMIT);

for (const r of bad) {
  console.error(`${relative(root, r.file).split(sep).join("/")}: ${r.lines} non-blank lines (limit < ${LIMIT})`);
}
if (bad.length > 0) {
  console.error(`check-lines: ${bad.length} file(s) too long.`);
  process.exit(1);
}
console.log(`check-lines: ${files.length} file(s) OK.`);
