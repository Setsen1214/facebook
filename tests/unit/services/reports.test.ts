import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createReportSchema } from "@/server/validators/reports.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/reports.service");

const UID = "11111111-1111-4111-8111-111111111111";
const REP = "33333333-3333-4333-8333-333333333333";
const MSG = "44444444-4444-4444-8444-444444444444";
const allow = { data: { allowed: true, remaining: 9, retry_after_sec: 0 } };
const input = { targetType: "message" as const, targetId: MSG, reason: "harassment" as const, note: undefined };

// AC-M2-19 (reason required, own status), AC-M2-25 (message reports), AC-M2-27 (10/hour).
describe("reports.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:check_rate_limit", allow).on("reports", { data: { id: REP } });
  });

  it("a reason is required by the validator", () => {
    expect(createReportSchema.safeParse({ targetType: "post", targetId: MSG }).success).toBe(false);
    expect(createReportSchema.safeParse({ ...input, reason: "boring" }).success).toBe(false);
  });

  it("creates a report as the caller; the DB sets priority and snapshot", async () => {
    expect(await svc.createReport({ ...input, note: "тайлбар" })).toEqual({ ok: true, data: { id: REP } });
    expect(f.argsOf("reports", "insert")[0]).toEqual([{ reporter_id: UID, target_type: "message", target_id: MSG, reason: "harassment", note: "тайлбар" }]);
    expect(f.argsOf("rpc:check_rate_limit", "args")[0]).toEqual([{ scope: "report", subject: "self", window_sec: 3600, max: 10 }]);
  });

  it("is rate limited; a non-participant message report is FORBIDDEN", async () => {
    f.on("reports", { error: { code: "42501" } });
    expect(code(await svc.createReport(input))).toBe("FORBIDDEN");
    f.on("rpc:check_rate_limit", { data: { allowed: false, remaining: 0, retry_after_sec: 600 } });
    expect(code(await svc.createReport(input))).toBe("RATE_LIMITED");
  });

  it("lists only the caller's reports without staff-only columns", async () => {
    const row = { id: REP, target_type: "post", target_id: MSG, reason: "spam", status: "upheld", created_at: "2026-12-04T00:00:00+00:00", decided_at: null };
    f.on("reports", { data: [row] });
    expect(await svc.listMyReports({ cursor: null, limit: 10 })).toMatchObject({ ok: true, data: { items: [{ id: REP, status: "upheld" }], nextCursor: null } });
    expect(f.argsOf("reports", "eq")[0]).toEqual(["reporter_id", UID]);
    const [columns] = f.argsOf("reports", "select")[0] as [string];
    expect(columns).not.toMatch(/snapshot|decided_by|decision_reason/);
  });

  it("never uses the service role", () => {
    for (const file of ["src/server/services/reports.service.ts", "src/server/db/queries/reports.ts"]) {
      expect(readFileSync(file, "utf8")).not.toMatch(/service-client|getServiceClient/);
    }
  });
});
