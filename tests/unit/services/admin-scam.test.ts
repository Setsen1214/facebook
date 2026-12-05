import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const requireStaff = vi.fn();
vi.mock("@/server/services/admin-guard.service", () => ({ requireStaff: (...a: unknown[]) => requireStaff(...a) }));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/admin-scam.service");

const MOD = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const RID = "33333333-3333-4333-8333-333333333333";
const ev = `${RID}/44444444-4444-4444-8444-444444444444.png`;
const row = { id: RID, reporter_id: "r", subject_kind: "username", subject_username: "bat", subject_profile_id: null, scam_type: "other", description: "x".repeat(25), status: "open", created_at: "2026-12-05T00:00:00Z", scam_evidence: [{ path: ev }] };

// AC-M3-13, AC-M3-14 (reason, audit in DB, staff session), AC-M3-16 (signed evidence URLs).
describe("admin-scam.service", () => {
  beforeEach(() => {
    f.reset();
    requireStaff.mockResolvedValue({ ok: true, data: { userId: MOD, role: "moderator", aal2AtSec: 1 } });
  });

  it("the queue has open reports with 10-minute signed evidence URLs", async () => {
    f.on("scam_reports", { data: [row] }).on("storage:createSignedUrls", { data: [{ path: ev, signedUrl: "https://signed/ev" }] });
    expect(await svc.listScamQueue()).toMatchObject({ ok: true, data: [{ id: RID, subjectHandle: "bat", evidenceUrls: ["https://signed/ev"], isOwn: false }] });
    expect(f.argsOf("scam_reports", "eq")).toEqual([["status", "open"]]);
    const signed = f.callsTo("storage:createSignedUrls")[0]!;
    expect(signed.ops).toEqual([["bucket", ["scam-evidence"]], ["args", [[ev], 600]]]);
  });

  it("non-staff are refused before any query", async () => {
    requireStaff.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN", message: "x" } });
    expect(code(await svc.listScamQueue())).toBe("FORBIDDEN");
    expect(code(await svc.decideScamReport({ id: RID, decision: "uphold", reason: "Нотлогдсон" }))).toBe("FORBIDDEN");
    expect(f.calls).toHaveLength(0);
  });

  it("decisions go through the DB functions; DB errors map to codes", async () => {
    expect(code(await svc.decideScamReport({ id: RID, decision: "uphold", reason: "Нотлогдсон" }))).toBe("ok");
    expect(f.argsOf("rpc:decide_scam_report", "args")[0]).toEqual([{ p_id: RID, p_decision: "uphold", p_reason: "Нотлогдсон" }]);
    f.on("rpc:decide_scam_response", { error: { code: "P0002" } });
    expect(code(await svc.decideScamResponse({ id: RID, decision: "accept", reason: "x" }))).toBe("NOT_FOUND");
    f.on("rpc:decide_scam_report", { error: { code: "42501" } });
    expect(code(await svc.decideScamReport({ id: RID, decision: "dismiss", reason: "x" }))).toBe("FORBIDDEN");
  });

  it("never uses the service-role client", () => {
    expect(readFileSync("src/server/services/admin-scam.service.ts", "utf8")).not.toContain("service-client");
  });
});
