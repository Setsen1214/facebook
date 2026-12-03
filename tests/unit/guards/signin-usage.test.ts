import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { describe, expect, it } from "vitest";

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)],
  );
}

describe("sign-in guard (AC-M1-08)", () => {
  it("calls signInWithPassword only under src/server/", () => {
    const server = join("src", "server") + sep;
    const hits = files("src")
      .filter((f) => !f.startsWith(server))
      .filter((f) => readFileSync(f, "utf8").includes("signInWithPassword"));
    expect(hits).toEqual([]);
  });
});
