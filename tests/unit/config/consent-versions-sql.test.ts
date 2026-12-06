import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONSENT_VERSIONS } from "@/config/consent-versions";

// Launch fix N3: the DB table consent_versions must equal src/config/consent-versions.ts.
// When a consent text changes, bump both (a new migration updates the table row).
const SQL = readFileSync("supabase/migrations/20261212100300_fix3_consent_versions.sql", "utf8");

function sqlVersions(): Record<string, string> {
  const rows = [...SQL.matchAll(/\('([a-z_]+)', '([^']+)'\)/g)];
  return Object.fromEntries(rows.map((m) => [m[1], m[2]]));
}

describe("consent_versions migration", () => {
  it("lists every consent kind with the app's current version", () => {
    expect(sqlVersions()).toEqual(CONSENT_VERSIONS);
  });
});
