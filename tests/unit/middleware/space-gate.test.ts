import { describe, expect, it } from "vitest";
import { COMING_SOON, isGatedPath, spaceGate } from "@/lib/middleware/space-gate";

const gate = (pathname: string, flagOn: boolean, space: "main" | "teen" | null = null) =>
  spaceGate({ pathname, flagOn, space, signedIn: space !== null });

// T-M5-26 (AC-M5-01, AC-M5-02): flag off shows coming-soon for /teen and /parent; teens stay in /teen.
describe("spaceGate", () => {
  it("ignores every other path (sessionRedirect decides)", () => {
    for (const p of ["/feed", "/market", "/teenager", "/parents", "/"]) {
      expect(isGatedPath(p)).toBe(false);
      expect(gate(p, false, "teen")).toBeNull();
    }
  });

  it("flag off: /teen and /parent show coming-soon for everyone", () => {
    for (const space of [null, "main", "teen"] as const) {
      for (const p of ["/teen", "/teen/groups", "/parent", "/parent/accept"]) expect(gate(p, false, space)).toEqual({ target: COMING_SOON });
      expect(gate(COMING_SOON, false, space)).toEqual({ target: null });
    }
  });

  it("flag on: coming-soon goes to /teen; /teen is left to the space rules", () => {
    expect(gate(COMING_SOON, true, "teen")).toEqual({ target: "/teen" });
    expect(gate("/teen/friends", true, "teen")).toBeNull();
    expect(gate("/teen", true, "main")).toBeNull();
  });

  it("flag on: /parent is for signed-in Main users; teens go to /teen", () => {
    expect(gate("/parent", true, "main")).toEqual({ target: null });
    expect(gate("/parent", true, "teen")).toEqual({ target: "/teen" });
    expect(gate("/parent/accept", true, "teen")).toEqual({ target: "/teen" });
    expect(gate("/parent", true, null)).toEqual({ target: "/login" });
    expect(gate("/parent/accept", true, null)).toEqual({ target: null });
  });
});
