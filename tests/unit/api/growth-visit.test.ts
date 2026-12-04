import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { isAllowedOrigin } from "@/lib/origin";

vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({ getEnv: () => ({ SITE_URL: "https://bodit.example" }) }));
const recordVisit = vi.fn();
vi.mock("@/server/services/growth.service", () => ({ recordVisit: (...a: unknown[]) => recordVisit(...a) }));
const { POST } = await import("@/app/api/growth/visit/route");

const post = (body: unknown, origin: string | null = "https://bodit.example", cookie = "") =>
  new NextRequest("https://bodit.example/api/growth/visit", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", "x-forwarded-for": "8.8.8.8", cookie, ...(origin ? { origin } : {}) },
  });

// AC-M1-25 and the CSRF rule of spec 6.3.
describe("POST /api/growth/visit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    recordVisit.mockResolvedValue({ ok: true, data: { counted: true, seenCookie: "2026-12-03:ub" } });
  });

  it("checks the Origin against SITE_URL", () => {
    expect(isAllowedOrigin("https://bodit.example", "https://bodit.example/")).toBe(true);
    expect(isAllowedOrigin("https://evil.example", "https://bodit.example")).toBe(false);
    expect(isAllowedOrigin("null", "https://bodit.example")).toBe(false);
    expect(isAllowedOrigin(null, "https://bodit.example")).toBe(false);
  });

  it("refuses a cross-site or missing Origin with 403", async () => {
    expect((await POST(post({ source: "ub" }, "https://evil.example"))).status).toBe(403);
    expect((await POST(post({ source: "ub" }, null))).status).toBe(403);
    expect(recordVisit).not.toHaveBeenCalled();
  });

  it("validates the slug", async () => {
    expect((await POST(post({ source: "Bad Slug" }))).status).toBe(400);
    expect((await POST(post("nope"))).status).toBe(400);
  });

  it("passes the seen cookie and IP, and stores the updated cookie", async () => {
    const res = await POST(post({ source: "ub" }, "https://bodit.example", "ref_seen=2026-12-02:ub"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, data: {} });
    expect(recordVisit).toHaveBeenCalledWith("ub", "2026-12-02:ub", "8.8.8.8");
    expect(res.headers.get("set-cookie")).toMatch(/ref_seen=2026-12-03%3Aub|ref_seen=2026-12-03:ub/);
    expect(res.headers.get("set-cookie")).toMatch(/HttpOnly/i);
  });

  it("answers 429 when the IP limit is hit", async () => {
    recordVisit.mockResolvedValue({ ok: false, error: { code: "RATE_LIMITED", message: "x", retryAfterSec: 60 } });
    expect((await POST(post({ source: "ub" }))).status).toBe(429);
  });
});
