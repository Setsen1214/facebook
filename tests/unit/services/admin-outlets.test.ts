import { beforeEach, describe, expect, it, vi } from "vitest";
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
    const r = await svc.listOutletQueue();
    expect(r).toMatchObject({ ok: true, data: [{ id: OID, isOwn: false }, { isOwn: true }] });
    expect(f.callsTo("outlets")[0]!.ops).toContainEqual(["order", ["created_at"]]);
    expect(f.argsOf("outlets", "eq")).toEqual([["status", "pending"]]);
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
