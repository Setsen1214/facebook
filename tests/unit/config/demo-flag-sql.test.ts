import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Launch fix M5: production must start with demo rows hidden.
const SQL = readFileSync("supabase/migrations/20261212100200_fix3_demo_content_flag.sql", "utf8");

describe("demo_content flag migration", () => {
  it("creates the flag switched off", () => {
    expect(SQL).toMatch(/values \('demo_content', false\)/);
  });
});
