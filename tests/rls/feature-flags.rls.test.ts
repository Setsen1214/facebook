import { describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";

// AC-M0-13: readable by authenticated, not writable by any client role.
describe("feature_flags (AC-M0-13)", () => {
  it("is readable by authenticated users", async () => {
    for (const actor of ["user_main", "teen", "moderator"] as const) {
      const db = await as(actor);
      const { data, error } = await db.from("feature_flags").select("name, enabled").eq("name", "teen_space");
      expect(error).toBeNull();
      expect(data).toEqual([{ name: "teen_space", enabled: false }]);
    }
  });

  it("is not readable by anon", async () => {
    const { error } = await (await as("anon")).from("feature_flags").select("name");
    expect(error?.code).toBe("42501");
  });

  for (const actor of ["user_main", "admin", "anon"] as const) {
    it(`is not writable by ${actor}`, async () => {
      const db = await as(actor);
      const ins = await db.from("feature_flags").insert({ name: "rls_probe", enabled: true });
      expect(ins.error?.code).toBe("42501");
      const upd = await db.from("feature_flags").update({ enabled: true }).eq("name", "teen_space");
      expect(upd.error?.code).toBe("42501");
      const del = await db.from("feature_flags").delete().eq("name", "teen_space");
      expect(del.error?.code).toBe("42501");
    });
  }

  it("keeps the seeded value after the write attempts", async () => {
    const { data } = await admin().from("feature_flags").select("enabled").eq("name", "teen_space").single();
    expect(data?.enabled).toBe(false);
  });

  it("is_feature_on returns only a boolean, for anon too (accepted grant)", async () => {
    for (const actor of ["anon", "user_main"] as const) {
      const { data, error } = await (await as(actor)).rpc("is_feature_on", { flag_name: "teen_space" });
      expect(error).toBeNull();
      expect(data).toBe(false);
    }
    const { data } = await (await as("anon")).rpc("is_feature_on", { flag_name: "no_such_flag" });
    expect(data).toBe(false);
  });
});
