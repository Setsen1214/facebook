import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCursor } from "@/lib/cursor";

vi.mock("server-only", () => ({}));
const requireStaff = vi.fn();
vi.mock("@/server/services/admin-guard.service", () => ({ requireStaff: (...a: unknown[]) => requireStaff(...a) }));
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => ({ own: true }) }));
const q = { selectQueueTier: vi.fn(), reportDetails: vi.fn(), decide: vi.fn() };
vi.mock("@/server/db/queries/admin-reports", () => q);
const svc = await import("@/server/services/admin-reports.service");

const MOD = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const id = (n: number) => `cccccccc-cccc-4ccc-8ccc-${String(n).padStart(12, "0")}`;
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
const row = (n: number, priority = "normal", h = 1) => ({
  id: id(n), reporter_id: "r", target_type: "post", target_id: id(99), reason: "spam", note: null,
  priority, status: "open", created_at: hoursAgo(h), decided_at: null,
});
const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);

// T-M2-60 (AC-M2-19..21): urgent first then oldest, 12 h SLA for urgent, details via
// report_details, decisions via decide_report, always the staff member's own session.
describe("admin reports", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireStaff.mockResolvedValue({ ok: true, data: { userId: MOD, role: "moderator" } });
  });

  it("puts urgent reports first and marks the 12 h SLA breach", async () => {
    q.selectQueueTier.mockImplementation(async (_db, urgent: boolean) => (urgent ? [row(1, "urgent", 13), row(2, "urgent", 2)] : [row(3, "normal", 50)]));
    const res = await svc.listReportQueue({ cursor: null, limit: 10 });
    if (!res.ok) throw new Error("expected ok");
    expect(res.data.items.map((r) => [r.id, r.slaBreached])).toEqual([[id(1), true], [id(2), false], [id(3), false]]);
    expect(res.data.items[0]?.ageHours).toBe(13);
    expect(res.data.nextCursor).toBeNull();
  });

  it("pages across the two tiers with a tier cursor", async () => {
    q.selectQueueTier.mockImplementation(async (_db, urgent: boolean, _c, take: number) =>
      (urgent ? [row(1, "urgent", 5)] : Array.from({ length: take }, (_, i) => row(10 + i, "normal", 40 - i))));
    const res = await svc.listReportQueue({ cursor: null, limit: 10 });
    if (!res.ok) throw new Error("expected ok");
    const next = decodeCursor(res.data.nextCursor);
    expect(next).toMatchObject({ tier: 1, id: id(18) });
    await svc.listReportQueue({ cursor: next, limit: 10 });
    expect(q.selectQueueTier.mock.calls.at(-1)?.slice(1, 3)).toEqual([false, next]);
    expect(q.selectQueueTier.mock.calls.some((c) => c[1] === true && c[2] === next)).toBe(false);
  });

  it("details come from report_details; content actions only where supported", async () => {
    q.reportDetails.mockResolvedValue({ ...row(1), reporter_id: MOD, snapshot: { body: "x" }, decision_reason: null });
    const res = await svc.getReport(id(1));
    expect(res).toMatchObject({ ok: true, data: { isOwn: true, canModerate: true, snapshot: { body: "x" } } });
    q.reportDetails.mockResolvedValue({ ...row(2), target_type: "profile", snapshot: null, decision_reason: null });
    expect(await svc.getReport(id(2))).toMatchObject({ ok: true, data: { canModerate: false } });
    expect(code(await svc.getReport("x"))).toBe("NOT_FOUND");
  });

  it("maps decide_report errors", async () => {
    const input = { id: id(1), decision: "uphold" as const, reason: "r", contentAction: "hide" as const };
    q.decide.mockResolvedValueOnce(null).mockResolvedValueOnce("42501").mockResolvedValueOnce("P0002").mockResolvedValueOnce("22023");
    expect(code(await svc.decideReport(input))).toBe("ok");
    expect(code(await svc.decideReport(input))).toBe("FORBIDDEN");
    expect(code(await svc.decideReport(input))).toBe("CONFLICT");
    expect(code(await svc.decideReport(input))).toBe("VALIDATION");
    requireStaff.mockResolvedValueOnce({ ok: false, error: { code: "MFA_REQUIRED" } });
    expect(code(await svc.decideReport(input))).toBe("MFA_REQUIRED");
  });

  it("never uses the service role", () => {
    for (const f of ["src/server/services/admin-reports.service.ts", "src/server/db/queries/admin-reports.ts"]) {
      expect(readFileSync(f, "utf8")).not.toMatch(/service-client|getServiceClient/);
    }
  });
});
