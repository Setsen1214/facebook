import { beforeEach, describe, expect, it, vi } from "vitest";
import { markVisit, parseRefSlug } from "@/lib/ref";
import { sourceSchema, waitlistSchema } from "@/server/validators/growth.schema";

vi.mock("server-only", () => ({}));
const checkLimit = vi.fn();
vi.mock("@/server/services/rate-limit.service", () => ({
  checkLimit: (...a: unknown[]) => checkLimit(...a),
  subjects: { ip: (v: string) => `ip(${v})` },
  rateLimited: (d: { retryAfterSec: number }) => ({ ok: false, error: { code: "RATE_LIMITED", retryAfterSec: d.retryAfterSec } }),
}));
const insertWaitlistEntry = vi.fn();
const recordSourceVisit = vi.fn();
vi.mock("@/server/services/growth-anon.service", () => ({
  insertWaitlistEntry: (...a: unknown[]) => insertWaitlistEntry(...a),
  recordSourceVisit: (...a: unknown[]) => recordSourceVisit(...a),
}));
const requireStaff = vi.fn();
vi.mock("@/server/services/admin-guard.service", () => ({ requireStaff: (...a: unknown[]) => requireStaff(...a) }));
const rpc = vi.fn();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => ({ rpc }) }));

const svc = await import("@/server/services/growth.service");
const open = { allowed: true, remaining: 4, retryAfterSec: 0 };

// AC-M1-21, AC-M1-23, AC-M1-25, AC-M1-27.
describe("growth.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    checkLimit.mockResolvedValue(open);
    requireStaff.mockResolvedValue({ ok: true, data: { userId: "a1", role: "admin" } });
    recordSourceVisit.mockResolvedValue(true);
  });

  it("validates slugs and waitlist input", () => {
    expect(sourceSchema.safeParse({ slug: "ix-surguuli", label: "ИС" }).success).toBe(true);
    for (const slug of ["A-b", "a", "a".repeat(41), "a_b", "мн"]) expect(sourceSchema.safeParse({ slug, label: "x" }).success).toBe(false);
    expect(waitlistSchema.safeParse({ email: "a@b.mn", consent: "on" }).success).toBe(true);
    expect(waitlistSchema.safeParse({ email: "a@b.mn" }).success).toBe(false);
    expect(parseRefSlug("ok-1")).toBe("ok-1");
    expect(parseRefSlug("Bad")).toBeNull();
  });

  it("waitlist: rate limited per IP-hash, stores the ref slug, same answer for duplicates", async () => {
    expect(await svc.submitWaitlist({ email: "a@b.mn", consent: true }, { ip: "1.1.1.1", ref: "ub-uni" })).toEqual({ ok: true, data: {} });
    expect(checkLimit).toHaveBeenCalledWith("waitlist", "ip(1.1.1.1)");
    expect(insertWaitlistEntry).toHaveBeenCalledWith(expect.objectContaining({ email: "a@b.mn", ref_source: "ub-uni" }));
    await svc.submitWaitlist({ email: "a@b.mn", consent: true }, { ip: "1.1.1.1", ref: "<bad>" });
    expect(insertWaitlistEntry).toHaveBeenLastCalledWith(expect.objectContaining({ ref_source: null }));
    checkLimit.mockResolvedValue({ allowed: false, remaining: 0, retryAfterSec: 900 });
    expect(await svc.submitWaitlist({ email: "c@d.mn", consent: true }, { ip: "1.1.1.1", ref: null })).toMatchObject({ error: { code: "RATE_LIMITED" } });
  });

  it("createSource is admin-only, audited by create_source, CONFLICT on a taken slug", async () => {
    rpc.mockResolvedValueOnce({ data: "id-1", error: null });
    expect(await svc.createSource({ slug: "ub", label: "UB", kind: "qr" })).toEqual({ ok: true, data: { id: "id-1" } });
    expect(requireStaff).toHaveBeenCalledWith("admin");
    expect(rpc).toHaveBeenCalledWith("create_source", { p_slug: "ub", p_label: "UB", p_kind: "qr" });
    rpc.mockResolvedValueOnce({ data: null, error: { code: "23505" } });
    expect(await svc.createSource({ slug: "ub", label: "UB", kind: "qr" })).toMatchObject({ error: { code: "CONFLICT", fields: { slug: expect.any(String) } } });
    requireStaff.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN" } });
    expect(await svc.createSource({ slug: "x1", label: "X", kind: "qr" })).toMatchObject({ error: { code: "FORBIDDEN" } });
  });

  it("counts a visit once per browser per source per day", async () => {
    const now = new Date("2026-12-03T10:00:00Z");
    const first = await svc.recordVisit("ub", undefined, "1.1.1.1", now);
    expect(first).toEqual({ ok: true, data: { counted: true, seenCookie: "2026-12-03:ub" } });
    const again = await svc.recordVisit("ub", "2026-12-03:ub", "1.1.1.1", now);
    expect(again).toMatchObject({ data: { counted: false } });
    expect(recordSourceVisit).toHaveBeenCalledTimes(1);
    expect(markVisit("2026-12-02:ub", "ub", "2026-12-03")).toEqual({ count: true, value: "2026-12-03:ub" });
    expect(markVisit("2026-12-03:a1,b2", "c3", "2026-12-03").value).toBe("2026-12-03:a1,b2,c3");
  });
});
