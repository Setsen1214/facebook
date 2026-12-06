import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
// @ts-expect-error -- plain .mjs script without types
import { coverage, mentions } from "../../../scripts/rls-coverage.mjs";

// RLS coverage script (T-M6-27, AC-M6-06): table to test-file report, fails on a gap.
const SCRIPT = join(process.cwd(), "scripts", "rls-coverage.mjs");
const dir = mkdtempSync(join(tmpdir(), "rls-coverage-"));
writeFileSync(join(dir, "a.rls.test.ts"), `await db.from("posts").select("id");`);
writeFileSync(join(dir, "b.rls.test.ts"), "// covers comments and posts_extra via sql: public.comments");
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const run = (tables: string) => spawnSync(process.execPath, [SCRIPT, "--dir", dir, "--tables", tables], { encoding: "utf8" });

describe("rls-coverage", () => {
  it("matches quoted names, members and whole words only", () => {
    expect(mentions(`from("posts")`, "posts")).toBe(true);
    expect(mentions("public.comments", "comments")).toBe(true);
    expect(mentions("reposts", "posts")).toBe(false);
    expect(mentions("posts_extra", "posts")).toBe(false);
  });

  it("lists the files per table", () => {
    const files = [{ name: "a", src: `"posts"` }, { name: "b", src: "comments and posts" }];
    expect(coverage(["posts", "likes"], files)).toEqual([{ table: "posts", files: ["a", "b"] }, { table: "likes", files: [] }]);
  });

  it("passes when every table has a test file", () => {
    const r = run("posts,comments");
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("posts: a.rls.test.ts");
  });

  it("fails and names the uncovered table", () => {
    const r = run("posts,likes");
    expect(r.status).toBe(1);
    expect(r.stdout).toContain("likes: NO TEST FILE");
    expect(r.stderr).toContain("no RLS test file for: likes");
  });
});
