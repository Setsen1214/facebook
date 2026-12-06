import { describe, expect, it } from "vitest";
import { as } from "./harness/as";

// admin_sessions (spec data 3, AC-M1-16): no client access at all; only the proxy's service
// client reads and writes it. Staff cannot read or forge their own inactivity row either.
describe("admin_sessions", () => {
  it("no persona reads, inserts, updates or deletes", async () => {
    for (const actor of ["anon", "user_main", "moderator", "admin"] as const) {
      const db = await as(actor);
      expect((await db.from("admin_sessions").select("user_id")).error, actor).not.toBeNull();
      expect((await db.from("admin_sessions").insert({ user_id: "00000000-0000-4000-8000-000000000000" })).error, actor).not.toBeNull();
      expect((await db.from("admin_sessions").update({ last_seen_at: new Date().toISOString() }).neq("user_id", "")).error, actor).not.toBeNull();
      expect((await db.from("admin_sessions").delete().neq("user_id", "")).error, actor).not.toBeNull();
    }
  });
});
