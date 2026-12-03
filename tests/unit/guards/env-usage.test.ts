import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)],
  );
}

describe("env guard (AC-M0-05)", () => {
  it("reads process.env only in src/config/env.ts", () => {
    const allowed = join("src", "config", "env.ts");
    const hits = files("src")
      .filter((f) => /\.(ts|tsx|js|mjs)$/.test(f) && f !== allowed)
      .filter((f) => /process\s*\.\s*env|process\s*\[\s*["']env/.test(readFileSync(f, "utf8")));
    expect(hits).toEqual([]);
  });

  it("keeps .env.local and other env files out of git", () => {
    const ignore = readFileSync(".gitignore", "utf8").split("\n").map((l) => l.trim());
    expect(ignore).toContain(".env*");
    expect(ignore).toContain("!.env.example");
  });
});
