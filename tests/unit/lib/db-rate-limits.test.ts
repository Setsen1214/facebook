import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { LimitScope } from "@/server/services/rate-limit.service";

vi.mock("server-only", () => ({}));
const { LIMITS } = await import("@/server/services/rate-limit.service");

// Launch fix M3: the DB insert triggers must use the same window and max as the services.
const SQL = readFileSync("supabase/migrations/20261212100100_fix3_db_rate_limits.sql", "utf8");

function triggerArgs(): Array<[string, number, number]> {
  const rows = [...SQL.matchAll(/enforce_insert_rate_limit\('([a-z_]+)', '(\d+)', '(\d+)'\)/g)];
  return rows.map((m) => [m[1] ?? "", Number(m[2]), Number(m[3])]);
}

describe("DB rate-limit triggers", () => {
  it("cover posts, comments, messages, reports and listings at least", () => {
    const scopes = triggerArgs().map(([s]) => s);
    for (const s of ["post", "comment", "message", "report", "listing"]) expect(scopes).toContain(s);
  });

  it.each(triggerArgs())("%s matches LIMITS", (scope, windowSec, max) => {
    expect(LIMITS[scope as LimitScope]).toEqual({ windowSec, max });
  });

  it("teen messages use the teen_message limit", () => {
    expect(SQL).toContain(`v_window := ${LIMITS.teen_message.windowSec}`);
    expect(SQL).toContain(`v_max := ${LIMITS.teen_message.max}`);
  });
});
