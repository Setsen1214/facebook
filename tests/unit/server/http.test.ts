import { describe, expect, it } from "vitest";
import { fail, failFromError, ok, statusFor, STATUS_BY_CODE, toResponse } from "@/server/http";
import { ERROR_CODES } from "@/types/api";

describe("ok()", () => {
  it("wraps data in the success shape", () => {
    expect(ok({ a: 1 })).toEqual({ ok: true, data: { a: 1 } });
  });
});

describe("fail()", () => {
  it("returns the error shape with a message", () => {
    const r = fail("NOT_FOUND");
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe("NOT_FOUND");
      expect(r.error.message.length).toBeGreaterThan(0);
      expect(r.error).not.toHaveProperty("fields");
    }
  });

  it("keeps field errors and rounds retryAfterSec for RATE_LIMITED only", () => {
    const v = fail("VALIDATION", { fields: { email: "x" } });
    expect(!v.ok && v.error.fields).toEqual({ email: "x" });
    const r = fail("RATE_LIMITED", { retryAfterSec: 12.2 });
    expect(!r.ok && r.error.retryAfterSec).toBe(13);
    const f = fail("FORBIDDEN", { retryAfterSec: 5 });
    expect(!f.ok && f.error.retryAfterSec).toBeUndefined();
  });

  it("never leaks an Error message or stack", () => {
    const err = new Error('relation "secret_table" does not exist');
    const r = failFromError(err);
    const text = JSON.stringify(r);
    expect(text).not.toContain("secret_table");
    expect(text).not.toContain(err.stack ?? "never");
    expect(!r.ok && r.error.code).toBe("INTERNAL");
  });

  it("ignores extra keys smuggled through options", () => {
    const opts = { message: "raw db error", stack: "at x" } as never;
    const text = JSON.stringify(fail("CONFLICT", opts));
    expect(text).not.toContain("raw db error");
    expect(text).not.toContain("at x");
  });
});

describe("status map", () => {
  it("covers every code", () => {
    for (const code of ERROR_CODES) expect(STATUS_BY_CODE[code]).toBeGreaterThanOrEqual(400);
  });

  it("maps results to statuses", () => {
    expect(statusFor(ok(1))).toBe(200);
    expect(statusFor(ok(1), 201)).toBe(201);
    expect(statusFor(fail("RATE_LIMITED"))).toBe(429);
    expect(statusFor(fail("INTERNAL"))).toBe(500);
  });

  it("builds a JSON response with Retry-After", async () => {
    const res = toResponse(fail("RATE_LIMITED", { retryAfterSec: 30 }));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("30");
    expect(await res.json()).toMatchObject({ ok: false, error: { code: "RATE_LIMITED" } });
  });
});
