import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { clientIp, emailHash, hmacBytes, hmacHex, ipHash, normalizeIp, sameDigest } from "@/lib/hmac";

const KEY = "k".repeat(32);
const OTHER = "o".repeat(32);

describe("hmac", () => {
  it("matches node's HMAC-SHA256", () => {
    const expected = createHmac("sha256", KEY).update("АА12345678").digest("hex");
    expect(hmacHex("АА12345678", KEY)).toBe(expected);
    expect(hmacBytes("АА12345678", KEY).toString("hex")).toBe(expected);
  });

  it("depends on the key and never contains the input", () => {
    expect(hmacHex("x", KEY)).not.toBe(hmacHex("x", OTHER));
    expect(hmacHex("99112233", KEY)).not.toContain("99112233");
  });

  it("rejects short keys", () => {
    expect(() => hmacHex("x", "short")).toThrow(/at least 16/);
  });

  it("compares digests in constant time", () => {
    const a = hmacHex("a", KEY);
    expect(sameDigest(a, hmacHex("a", KEY))).toBe(true);
    expect(sameDigest(a, hmacHex("b", KEY))).toBe(false);
    expect(sameDigest("", "")).toBe(false);
  });
});

describe("ip and email hashing", () => {
  it("normalizes IPv4-mapped IPv6 and case", () => {
    expect(normalizeIp(" ::FFFF:10.0.0.1 ")).toBe("10.0.0.1");
    expect(normalizeIp("2001:DB8::1")).toBe("2001:db8::1");
    expect(ipHash("::ffff:10.0.0.1", KEY)).toBe(ipHash("10.0.0.1", KEY));
  });

  it("takes the first x-forwarded-for address", () => {
    expect(clientIp("203.0.113.5, 10.0.0.1")).toBe("203.0.113.5");
    expect(clientIp(null)).toBe("unknown");
    expect(clientIp("")).toBe("unknown");
  });

  it("hashes emails case-insensitively and separately from IPs", () => {
    expect(emailHash(" A@B.mn ", KEY)).toBe(emailHash("a@b.mn", KEY));
    expect(emailHash("1.2.3.4", KEY)).not.toBe(ipHash("1.2.3.4", KEY));
    expect(ipHash("1.2.3.4", KEY)).toMatch(/^[0-9a-f]{64}$/);
  });
});
