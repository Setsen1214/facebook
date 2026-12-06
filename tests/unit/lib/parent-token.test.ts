import { describe, expect, it } from "vitest";
import { hashParentEmail, hashParentToken, isParentToken, newParentToken, sha256Hex } from "@/lib/parent-token";

// AC-M5-05: one-time token stored only as a hash; email hashed, never stored raw.
describe("parent-token", () => {
  it("creates distinct 43-character base64url tokens", () => {
    const a = newParentToken();
    const b = newParentToken();
    expect(a).not.toBe(b);
    expect(isParentToken(a)).toBe(true);
    expect(isParentToken("short")).toBe(false);
    expect(isParentToken(`${a.slice(0, 42)}+`)).toBe(false);
  });

  it("hashes the token and the email as sha256 hex", () => {
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    const t = newParentToken();
    expect(hashParentToken(t)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashParentToken(t)).not.toContain(t);
  });

  it("normalises the email before hashing", () => {
    expect(hashParentEmail("  Parent@Example.MN ")).toBe(hashParentEmail("parent@example.mn"));
    expect(hashParentEmail("parent@example.mn")).toBe(sha256Hex("parent@example.mn"));
  });
});
