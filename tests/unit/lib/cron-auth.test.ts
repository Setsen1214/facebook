import { describe, expect, it } from "vitest";
import { isCronAuthorized } from "@/lib/cron-auth";

describe("isCronAuthorized", () => {
  const secret = "a-very-long-cron-secret-value";

  it("accepts the exact bearer secret", () => {
    expect(isCronAuthorized(`Bearer ${secret}`, secret)).toBe(true);
  });

  it("rejects missing, malformed or wrong headers", () => {
    for (const h of [null, undefined, "", secret, `bearer ${secret}`, `Bearer ${secret}x`, "Bearer ", `Basic ${secret}`]) {
      expect(isCronAuthorized(h, secret)).toBe(false);
    }
  });

  it("rejects everything when the secret is empty", () => {
    expect(isCronAuthorized("Bearer ", "")).toBe(false);
  });
});
