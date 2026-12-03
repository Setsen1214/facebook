import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = join(process.cwd(), "scripts", "check-lines.mjs");
const dirs: string[] = [];

function fixture(files: Record<string, number>): string {
  const root = mkdtempSync(join(tmpdir(), "check-lines-"));
  dirs.push(root);
  for (const [path, lines] of Object.entries(files)) {
    const full = join(root, path);
    mkdirSync(join(full, ".."), { recursive: true });
    const body = Array.from({ length: lines }, (_, i) => `const a${i} = ${i};\n\n`);
    writeFileSync(full, body.join(""));
  }
  return root;
}

function run(root: string) {
  return spawnSync(process.execPath, [SCRIPT, root], { encoding: "utf8" });
}

afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("check-lines", () => {
  it("passes when every file has 99 non-blank lines or fewer", () => {
    const root = fixture({ "src/a.ts": 99, "src/b.tsx": 10 });
    expect(run(root).status).toBe(0);
  });

  it("fails on a .ts or .tsx file with 100 non-blank lines", () => {
    expect(run(fixture({ "src/a.ts": 100 })).status).toBe(1);
    const res = run(fixture({ "src/c/b.tsx": 120 }));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain("src/c/b.tsx: 120");
  });

  it("fails on a long migration", () => {
    expect(run(fixture({ "supabase/migrations/1_x.sql": 100 })).status).toBe(1);
  });

  it("skips database.types.ts and node_modules", () => {
    const root = fixture({
      "src/types/database.types.ts": 500,
      "node_modules/pkg/index.ts": 500,
    });
    expect(run(root).status).toBe(0);
  });
});
