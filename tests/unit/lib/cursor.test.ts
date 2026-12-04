import { describe, expect, it } from "vitest";
import { clampLimit, decodeCursor, encodeCursor, toPage } from "@/lib/cursor";
import { paginationFrom } from "@/server/validators/pagination.schema";

// Cursor contract (AC-M2-11, AC-M2-32).
const id = "6f1b8d2e-3c4a-4b5d-8e6f-7a8b9c0d1e2f";
const ts = "2026-12-04T03:00:00.123+00:00";

describe("cursor", () => {
  it("round-trips with and without tier as base64url", () => {
    for (const c of [{ ts, id }, { tier: 1, ts, id }]) {
      const s = encodeCursor(c);
      expect(s).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(decodeCursor(s)).toEqual(c);
    }
  });

  it("rejects malformed, tampered or extra-field cursors", () => {
    const bad = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
    for (const v of [undefined, null, "", "%%%", "abc", bad({ ts, id: "x" }), bad({ ts: "yesterday", id }), bad({ ts, id, x: 1 }), bad({ tier: -1, ts, id }), "a".repeat(400)]) {
      expect(decodeCursor(v as string)).toBeNull();
    }
  });

  it("clamps limit to 10-20 with default 15", () => {
    expect(clampLimit(undefined)).toBe(15);
    expect(clampLimit("abc")).toBe(15);
    expect(clampLimit("")).toBe(15);
    expect(clampLimit(5)).toBe(10);
    expect(clampLimit("50")).toBe(20);
    expect(clampLimit("12.7")).toBe(12);
    expect(clampLimit(Infinity)).toBe(15);
  });

  it("toPage drops the probe row and sets nextCursor only when more exist", () => {
    const rows = Array.from({ length: 16 }, (_, i) => ({ id, ts, n: i }));
    const page = toPage(rows, 15, (r) => ({ ts: r.ts, id: r.id }));
    expect(page.items).toHaveLength(15);
    expect(decodeCursor(page.nextCursor)).toEqual({ ts, id });
    expect(toPage(rows.slice(0, 15), 15, (r) => ({ ts: r.ts, id: r.id })).nextCursor).toBeNull();
    expect(toPage([], 15, (r: { ts: string; id: string }) => r).nextCursor).toBeNull();
  });
});

describe("paginationFrom", () => {
  it("parses search params, clamps limit, rejects a bad cursor", () => {
    const good = paginationFrom(new URLSearchParams({ cursor: encodeCursor({ tier: 0, ts, id }), limit: "99" }));
    expect(good.success && good.data).toEqual({ cursor: { tier: 0, ts, id }, limit: 20 });
    const none = paginationFrom(new URLSearchParams());
    expect(none.success && none.data).toEqual({ cursor: null, limit: 15 });
    expect(paginationFrom(new URLSearchParams({ cursor: "nope" })).success).toBe(false);
  });
});
