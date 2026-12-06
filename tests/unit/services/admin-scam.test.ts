import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCursor } from "@/lib/cursor";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const requireStaff = vi.fn();
vi.mock("@/server/services/admin-guard.service", () => ({ requireStaff: (...a: unknown[]) => requireStaff(...a) }));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/admin-scam.service");

const MOD = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const RID = "33333333-3333-4333-8333-333333333333";
const PAGE = { cursor: null, limit: 10 };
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
    expect(await svc.listScamQueue(PAGE)).toMatchObject({ ok: true, data: { items: [{ id: RID, subjectHandle: "bat", evidenceUrls: ["https://signed/ev"], isOwn: false }], nextCursor: null } });
    expect(f.argsOf("scam_reports", "eq")).toEqual([["status", "open"]]);
    const signed = f.callsTo("storage:createSignedUrls")[0]!;
    expect(signed.ops).toEqual([["bucket", ["scam-evidence"]], ["args", [[ev], 600]]]);
  });

  it("both queues are cursor lists, oldest first on (created_at, id) (AC-M6-13)", async () => {
    const resp = (n: number) => ({ id: `${RID.slice(0, -2)}${String(n).padStart(2, "0")}`, report_id: RID, kind: "appeal", body: "x", created_at: `2026-12-05T00:00:${String(n).padStart(2, "0")}Z` });
    f.on("scam_responses", { data: Array.from({ length: 11 }, (_, i) => resp(i)) });
    const r = await svc.listScamResponses(PAGE);
    if (!r.ok) throw new Error("expected ok");
    expect(r.data.items).toHaveLength(10);
    const next = decodeCursor(r.data.nextCursor);
    expect(next).toEqual({ ts: "2026-12-05T00:00:09Z", id: resp(9).id });
    const ops = f.callsTo("scam_responses")[0]!.ops;
    expect(ops.filter(([op]) => op === "order").map(([, a]) => a)).toEqual([["created_at", { ascending: true }], ["id", { ascending: true }]]);
    expect(ops).toContainEqual(["limit", [11]]);
    f.reset();
    f.on("scam_reports", { data: [] });
    expect(await svc.listScamQueue({ cursor: next, limit: 10 })).toEqual({ ok: true, data: { items: [], nextCursor: null } });
    expect(f.argsOf("scam_reports", "or")[0]?.[0]).toContain(`id.gt.${resp(9).id}`);
  });

  it("non-staff are refused before any query", async () => {
    requireStaff.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN", message: "x" } });
    expect(code(await svc.listScamQueue(PAGE))).toBe("FORBIDDEN");
    expect(code(await svc.listScamResponses(PAGE))).toBe("FORBIDDEN");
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
