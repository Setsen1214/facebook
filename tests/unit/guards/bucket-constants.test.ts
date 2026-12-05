import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Storage bucket names live once, in src/server/db/storage.ts; services import them.
function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
  );
}

describe("bucket constants guard", () => {
  it("defines every *_BUCKET constant only in src/server/db/storage.ts", () => {
    const hits = files("src")
      .filter((f) => !f.endsWith(join("server", "db", "storage.ts")))
      .filter((f) => /export const [A-Z_]+_BUCKET\b/.test(readFileSync(f, "utf8")));
    expect(hits).toEqual([]);
  });
});
