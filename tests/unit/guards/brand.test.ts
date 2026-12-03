import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_NAME } from "@/config/site";

const SKIP = new Set(["node_modules", ".temp", ".branches"]);

function files(root: string): string[] {
  if (!existsSync(root)) return [];
  if (statSync(root).isFile()) return [root];
  return readdirSync(root, { withFileTypes: true }).flatMap((e) =>
    SKIP.has(e.name) ? [] : files(join(root, e.name)),
  );
}

describe("brand guard (AC-M0-04)", () => {
  it('never writes "Facebook" in src/, supabase/ or README.md', () => {
    const hits = ["src", "supabase", "README.md"]
      .flatMap(files)
      .filter((f) => /facebook/i.test(readFileSync(f, "utf8")));
    expect(hits).toEqual([]);
  });

  it("uses the APP_NAME literal only in site.ts and i18n", () => {
    const hits = files("src")
      .filter((f) => !f.endsWith(join("config", "site.ts")) && !f.includes(join("lib", "i18n")))
      .filter((f) => readFileSync(f, "utf8").includes(APP_NAME));
    expect(hits).toEqual([]);
  });
});
