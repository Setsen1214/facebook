import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const requireStaff = vi.fn();
vi.mock("@/server/services/admin-guard.service", () => ({ requireStaff: (...a: unknown[]) => requireStaff(...a) }));
const rpc = vi.fn();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => ({ rpc }) }));
const selectAuditPage = vi.fn();
vi.mock("@/server/db/queries/audit", () => ({ selectAuditPage: (...a: unknown[]) => selectAuditPage(...a) }));

const svc = await import("@/server/services/audit.service");
const ID = "0f8b6c1e-2a3b-4c5d-8e9f-a0b1c2d3e4f5";
const row = (i: number) => ({ id: ID, created_at: `2026-12-03T10:00:${String(i).padStart(2, "0")}.123456+00:00`, actor_id: null, action: "x", target_type: "user", target_id: null, details: {} });

// AC-M1-18: admin-only viewer, keyset paging, audited writes.
describe("audit.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireStaff.mockResolvedValue({ ok: true, data: { userId: "a1", role: "admin" } });
  });

  it("round-trips a cursor and rejects tampered ones", () => {
    const key = { createdAt: "2026-12-03T10:00:00.123456+00:00", id: ID };
    expect(svc.decodeAuditCursor(svc.encodeAuditCursor(key))).toEqual(key);
    const evil = Buffer.from(`2026-12-03T10:00:00Z),id.gt.0|${ID}`).toString("base64url");
    expect(svc.decodeAuditCursor(evil)).toBeNull();
    expect(svc.decodeAuditCursor("%%%")).toBeNull();
    expect(svc.decodeAuditCursor(undefined)).toBeNull();
  });

  it("is admin-only", async () => {
    requireStaff.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN" } });
    expect(await svc.listAuditLog()).toMatchObject({ error: { code: "FORBIDDEN" } });
    expect(requireStaff).toHaveBeenCalledWith("admin");
    expect(selectAuditPage).not.toHaveBeenCalled();
  });

  it("returns 50 rows and a cursor when more exist", async () => {
    selectAuditPage.mockResolvedValue(Array.from({ length: 51 }, (_, i) => row(i % 60)));
    const r = await svc.listAuditLog();
    if (!r.ok) throw new Error("expected ok");
    expect(r.data.rows).toHaveLength(50);
    expect(svc.decodeAuditCursor(r.data.nextCursor)).toEqual({ createdAt: row(49).created_at, id: ID });
    expect(selectAuditPage).toHaveBeenCalledWith(expect.anything(), 51, null);
    selectAuditPage.mockResolvedValue([row(1)]);
    expect(await svc.listAuditLog(r.data.nextCursor)).toMatchObject({ data: { nextCursor: null } });
  });

  it("records an audit row through write_audit and maps a non-staff caller to FORBIDDEN", async () => {
    rpc.mockResolvedValueOnce({ data: ID, error: null });
    expect(await svc.recordAudit({ action: "source_create", targetType: "source", targetId: "s1", details: { slug: "ub" } })).toEqual({ ok: true, data: { id: ID } });
    expect(rpc).toHaveBeenCalledWith("write_audit", { p_action: "source_create", p_target_type: "source", p_target_id: "s1", p_details: { slug: "ub" } });
    rpc.mockResolvedValueOnce({ data: null, error: { code: "42501" } });
    expect(await svc.recordAudit({ action: "x", targetType: "y" })).toMatchObject({ error: { code: "FORBIDDEN" } });
  });
});
