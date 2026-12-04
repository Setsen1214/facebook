import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const requireStaff = vi.fn(async () => ({ ok: true, data: { userId: "m", role: "moderator" } }));
vi.mock("@/server/services/admin-guard.service", () => ({ requireStaff: () => requireStaff() }));
const rpc = vi.fn();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => ({ rpc }) }));
const svc = await import("@/server/services/admin-metrics.service");

const raw = {
  users: 10, verified: 4, signups_today: 1, signups_7d: 5, no_source: 7,
  per_source: [{ slug: "qr-a", label: "QR A", visits: 20, signups: 3 }],
  d1: { eligible: 8, returned: 2 }, d7: { eligible: 0, returned: 0 },
  posts_week: 9, active_week: 4, open_reports: 2,
  oldest_urgent: null, oldest_normal: "2026-12-01T00:00:00Z", pending_verifications: 1, oldest_verification: null,
};

// T-M2-64 (AC-M2-31): admin_metrics() shaped for the dashboard; rates null without data.
describe("admin metrics", () => {
  it("shapes the numbers and rates", async () => {
    rpc.mockResolvedValue({ data: raw, error: null });
    const res = await svc.getMetrics();
    expect(rpc).toHaveBeenCalledWith("admin_metrics");
    expect(res).toMatchObject({
      ok: true,
      data: {
        users: 10, verified: 4, signupsToday: 1, signups7d: 5, noSource: 7, openReports: 2,
        d1: { eligible: 8, returned: 2, rate: 0.25 }, d7: { eligible: 0, returned: 0, rate: null },
        postsPerActiveUserWeek: 2.25, perSource: [{ slug: "qr-a", visits: 20, signups: 3 }],
        queues: { oldestNormal: "2026-12-01T00:00:00Z", pendingVerifications: 1 },
      },
    });
  });

  it("no active users gives no posts-per-user figure", () => {
    expect(svc.shapeMetrics({ ...raw, active_week: 0 }).postsPerActiveUserWeek).toBeNull();
  });

  it("stops for non-staff", async () => {
    requireStaff.mockResolvedValueOnce({ ok: false, error: { code: "FORBIDDEN" } } as never);
    expect(await svc.getMetrics()).toMatchObject({ ok: false });
  });
});
