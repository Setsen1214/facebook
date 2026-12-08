import { describe, expect, it, vi } from "vitest";
import { invitesCopy } from "@/lib/i18n/copy/invites";
import { statsCopy } from "@/lib/i18n/copy/stats";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => ({}) }));
const { toPerSource } = await import("@/server/services/stats.service");
const { shapeMetrics } = await import("@/server/services/admin-metrics.service");

// T-M6-05 (AC-M6-03): invite sources show as one grouped "invites" row, never per user.
describe("invite grouping", () => {
  it("public stats label the invites group and keep 'other' for folded rows", () => {
    expect(toPerSource([{ label: null, count: 7, group: "invites" }, { label: null, count: 2 }, { label: "QR", count: 4 }]))
      .toEqual([{ label: invitesCopy.statsGroup, count: 7 }, { label: statsCopy.other, count: 2 }, { label: "QR", count: 4 }]);
  });

  it("the dashboard labels the invites group", () => {
    const m = shapeMetrics({
      users: 1, verified: 0, signups_today: 0, signups_7d: 0, no_source: 0, d1: null, d7: null,
      posts_week: 0, active_week: 0, open_reports: 0, oldest_urgent: null, oldest_normal: null,
      pending_verifications: 0, oldest_verification: null,
      per_source: [{ slug: "invites", label: null, group: "invites", visits: 3, signups: 2 }],
    });
    expect(m.perSource).toEqual([{ slug: "invites", label: invitesCopy.statsGroup, visits: 3, signups: 2 }]);
  });
});
