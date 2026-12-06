import { describe, expect, it } from "vitest";
import { buildCsp, makeNonce } from "@/lib/middleware/csp";

// T-M6-11 (AC-M6-10): nonce scripts only, no framing, Supabase allowed for data and images.
const base = { dev: false, supabaseUrl: "https://abc.supabase.co", https: true };

describe("csp", () => {
  it("nonces are fresh and unguessable", () => {
    const a = makeNonce();
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(makeNonce()).not.toBe(a);
  });

  it("allows scripts only with the nonce; no unsafe-inline or eval in production", () => {
    const csp = buildCsp("N0nce", base);
    expect(csp).toContain("script-src 'self' 'nonce-N0nce' 'strict-dynamic'");
    expect(csp).not.toMatch(/script-src[^;]*unsafe-(inline|eval)/);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("connect-src 'self' https://abc.supabase.co wss://abc.supabase.co");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("dev adds unsafe-eval (React debugging); local http has no upgrade", () => {
    const csp = buildCsp("n", { dev: true, supabaseUrl: "http://127.0.0.1:54321", https: false });
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain("ws://127.0.0.1:54321");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });
});
