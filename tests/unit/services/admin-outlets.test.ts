import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCursor } from "@/lib/cursor";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const requireStaff = vi.fn();
vi.mock("@/server/services/admin-guard.service", () => ({ requireStaff: (...a: unknown[]) => requireStaff(...a) }));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const removeFolder = vi.fn();
vi.mock("@/server/db/storage", async (load) => ({ ...(await load<object>()), removeFolder: (...a: unknown[]) => removeFolder(...a) }));
const svc = await import("@/server/services/admin-outlets.service");

const MOD = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OID = "22222222-2222-4222-8222-222222222222";
const PAGE = { cursor: null, limit: 10 };
const row = (applicant: string) => ({ id: OID, name: "Сонин", slug: "sonin-abcdef", description: "x", status: "pending", is_demo: false, created_at: "2026-12-01T00:00:00Z", applicant_id: applicant });

// AC-M4-01 (certificate deleted at decision, staff-only audited view), AC-M4-02, AC-M4-11.
describe("admin-outlets.service", () => {
  beforeEach(() => {
    f.reset();
    removeFolder.mockReset().mockResolvedValue(true);
    requireStaff.mockResolvedValue({ ok: true, data: { userId: MOD, role: "moderator", aal2AtSec: 1 } });
  });

  it("the queue lists pending applications oldest first and marks the staff member's own", async () => {
    f.on("outlets", { data: [row("u1"), row(MOD)] });
    const r = await svc.listOutletQueue(PAGE);
    expect(r).toMatchObject({ ok: true, data: { items: [{ id: OID, isOwn: false }, { isOwn: true }], nextCursor: null } });
    expect(f.callsTo("outlets")[0]!.ops).toContainEqual(["order", ["created_at", { ascending: true }]]);
    expect(f.argsOf("outlets", "eq")).toEqual([["status", "pending"]]);
  });

  it("pending and approved lists page with a (created_at, id) cursor (AC-M6-13)", async () => {
    const approved = (n: number) => ({ ...row("u1"), id: `${OID.slice(0, -2)}${String(n).padStart(2, "0")}`, status: "approved", created_at: `2026-12-01T00:00:${String(n).padStart(2, "0")}Z` });
    f.on("outlets", { data: Array.from({ length: 11 }, (_, i) => approved(i)) });
    const r = await svc.listApprovedOutlets(PAGE);
    if (!r.ok) throw new Error("expected ok");
    expect(r.data.items).toHaveLength(10);
    const next = decodeCursor(r.data.nextCursor);
    expect(next).toEqual({ ts: "2026-12-01T00:00:09Z", id: approved(9).id });
    expect(f.argsOf("outlets", "eq")).toEqual([["status", "approved"]]);
    expect(f.argsOf("outlets", "limit")).toEqual([[11]]);
    f.reset();
    f.on("outlets", { data: [] });
    await svc.listOutletQueue({ cursor: next, limit: 10 });
    expect(f.argsOf("outlets", "or")[0]?.[0]).toContain(`id.gt.${approved(9).id}`);
    requireStaff.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN", message: "x" } });
    expect(code(await svc.listApprovedOutlets(PAGE))).toBe("FORBIDDEN");
  });

  it("a decision goes through decide_outlet and deletes the certificate folder", async () => {
    expect(code(await svc.decideOutlet({ id: OID, decision: "approve", reason: "" }))).toBe("ok");
    expect(f.argsOf("rpc:decide_outlet", "args")[0]).toEqual([{ p_id: OID, p_decision: "approve", p_reason: "" }]);
    expect(removeFolder).toHaveBeenCalledWith(f.db, "outlet-docs", OID);
    removeFolder.mockClear();
    await svc.decideOutlet({ id: OID, decision: "suspend", reason: "Дүрэм зөрчсөн" });
    expect(removeFolder).not.toHaveBeenCalled();
  });

  it("maps DB errors; non-staff never reach the DB", async () => {
    f.on("rpc:decide_outlet", { error: { code: "P0002" } });
    expect(code(await svc.decideOutlet({ id: OID, decision: "approve", reason: "" }))).toBe("NOT_FOUND");
    expect(removeFolder).not.toHaveBeenCalled();
    f.reset();
    requireStaff.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN", message: "x" } });
    expect(code(await svc.decideOutlet({ id: OID, decision: "approve", reason: "" }))).toBe("FORBIDDEN");
    expect(code(await svc.issueCertUrl(OID))).toBe("FORBIDDEN");
    expect(f.calls).toHaveLength(0);
  });

  it("the certificate opens through open_outlet_cert and a 10-minute signed URL", async () => {
    const path = `${OID}/44444444-4444-4444-8444-444444444444.png`;
    f.on("rpc:open_outlet_cert", { data: path }).on("storage:createSignedUrls", { data: [{ path, signedUrl: "https://signed/cert" }] });
    expect(await svc.issueCertUrl(OID)).toEqual({ ok: true, data: { url: "https://signed/cert" } });
    expect(f.callsTo("storage:createSignedUrls")[0]!.ops).toEqual([["bucket", ["outlet-docs"]], ["args", [[path], 600]]]);
    f.on("rpc:open_outlet_cert", { data: null });
    expect(code(await svc.issueCertUrl(OID))).toBe("NOT_FOUND");
    expect(code(await svc.issueCertUrl("../x"))).toBe("NOT_FOUND");
  });
});
