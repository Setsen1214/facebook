import { describe, expect, it } from "vitest";
import { looksLikePhone, normalizePhone, phoneHmac, toBytea } from "@/lib/phone";

// Phone normalization and HMAC (AC-M3-10).
const PEPPER = "test-phone-pepper-0123456789";

describe("normalizePhone", () => {
  it("strips spaces, dashes, brackets and the +976 prefix", () => {
    for (const v of ["99112233", "9911 2233", "9911-2233", "+976 9911 2233", "+976-99112233", "97699112233", "00976 99112233", "(+976) 9911.2233"]) {
      expect(normalizePhone(v)).toBe("99112233");
    }
  });

  it("rejects anything that is not an 8-digit number", () => {
    for (const v of ["", "1234567", "991122334", "09911223", "abcd1234", "+1 99112233", "user-name", "/u/someone"]) {
      expect(normalizePhone(v)).toBeNull();
    }
    expect(looksLikePhone("Бат")).toBe(false);
    expect(looksLikePhone("8811 2233")).toBe(true);
  });
});

describe("phoneHmac", () => {
  it("gives the same 32 bytes for every spelling of one number", () => {
    const a = phoneHmac("+976 9911-2233", PEPPER)!;
    expect(a).toHaveLength(32);
    expect(phoneHmac("99112233", PEPPER)!.equals(a)).toBe(true);
    expect(phoneHmac("99112234", PEPPER)!.equals(a)).toBe(false);
  });

  it("depends on the pepper, never contains the number, and is null for non-phones", () => {
    const a = phoneHmac("99112233", PEPPER)!;
    expect(phoneHmac("99112233", `${PEPPER}-other`)!.equals(a)).toBe(false);
    expect(toBytea(a)).toMatch(/^\\x[0-9a-f]{64}$/);
    expect(toBytea(a)).not.toContain("99112233");
    expect(phoneHmac("nobody", PEPPER)).toBeNull();
  });
});
