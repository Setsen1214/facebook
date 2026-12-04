import { describe, expect, it } from "vitest";
import { isBlockedStatus, redirectFor } from "@/lib/login-redirect";

describe("login redirect (AC-M1-06)", () => {
  it("sends teens to /teen and Main users to /feed", () => {
    expect(redirectFor({ space: "teen", role: "user" })).toBe("/teen");
    expect(redirectFor({ space: "main", role: "user" })).toBe("/feed");
  });

  it("sends admins and moderators to /admin", () => {
    expect(redirectFor({ space: "main", role: "admin" })).toBe("/admin");
    expect(redirectFor({ space: "main", role: "moderator" })).toBe("/admin");
  });

  it("blocks every status except active", () => {
    expect(isBlockedStatus("active")).toBe(false);
    for (const s of ["suspended", "banned", "deactivated", "deleted"] as const) expect(isBlockedStatus(s)).toBe(true);
  });
});
