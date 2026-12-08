import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCursor } from "@/lib/cursor";

vi.mock("server-only", () => ({}));
const requireStaff = vi.fn();
vi.mock("@/server/services/admin-guard.service", () => ({ requireStaff: (...a: unknown[]) => requireStaff(...a) }));
const recordAudit = vi.fn();
vi.mock("@/server/services/audit.service", () => ({ recordAudit: (...a: unknown[]) => recordAudit(...a) }));
const order: string[] = [];
const profile = vi.fn();
const db = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => profile() }) }) }) };
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => db }));
vi.mock("@/server/db/service-client", () => ({ getServiceClient: () => ({ service: true }) }));
const q = { searchUsers: vi.fn(), selectUser: vi.fn(), upsertRole: vi.fn(), insertSanction: vi.fn(), liftSanctions: vi.fn() };
vi.mock("@/server/db/queries/admin-users", () => q);
const users = await import("@/server/services/admin-users.service");
const sanctions = await import("@/server/services/admin-sanctions.service");

const ADMIN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const U = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);
const row = (n: number) => ({ id: `bbbbbbbb-bbbb-4bbb-8bbb-${String(n).padStart(12, "0")}`, handle: `u${n}`, displayName: "U", space: "main", status: "active", role: "user", verified: true, createdAt: `2026-12-0${n % 9 + 1}T00:00:00.000Z` });

// T-M2-59 (AC-M2-29, AC-M1-18): admin-only search and detail, role change not on self,
// suspend/ban/unban, every change audited before the service-client write.
describe("admin users", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    order.length = 0;
    requireStaff.mockResolvedValue({ ok: true, data: { userId: ADMIN, role: "admin" } });
    recordAudit.mockImplementation(async () => { order.push("audit"); return { ok: true, data: { id: "x" } }; });
    for (const fn of [q.upsertRole, q.insertSanction, q.liftSanctions]) fn.mockImplementation(async () => { order.push("write"); return 1; });
    profile.mockResolvedValue({ data: { id: U } });
  });

  it("search is admin only and pages with lib/cursor", async () => {
    q.searchUsers.mockResolvedValue(Array.from({ length: 11 }, (_, i) => row(i)));
    const res = await users.searchUsers("бат", { cursor: null, limit: 10 });
    expect(requireStaff).toHaveBeenCalledWith("admin");
    if (!res.ok) throw new Error("expected ok");
    expect(res.data.items).toHaveLength(10);
    expect(decodeCursor(res.data.nextCursor)).toEqual({ ts: row(9).createdAt, id: row(9).id });
    expect(q.searchUsers.mock.calls[0]?.[2]).toBe(11);
    requireStaff.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN" } });
    expect(code(await users.searchUsers("бат", { cursor: null, limit: 10 }))).toBe("FORBIDDEN");
  });

  it("detail shows age, never the birthdate, and the active sanction", async () => {
    const ban = { id: "s1", kind: "ban", reasonCode: "spam", reason: "x", startsAt: "2026-01-01T00:00:00Z", endsAt: null, liftedAt: null };
    q.selectUser.mockResolvedValue({
      profile: { id: U, handle: "bat", display_name: "Бат", space: "main", status: "active", created_at: "2026-01-01T00:00:00Z" },
      role: "user", verification: { verified: true, locked: false, rejection_count: 1 }, birthdate: "1990-01-01", sanctions: [ban],
    });
    const res = await users.getUser(U);
    if (!res.ok) throw new Error("expected ok");
    expect(res.data.age).toBeGreaterThanOrEqual(36);
    expect(JSON.stringify(res.data)).not.toContain("1990-01-01");
    expect(res.data.activeSanction?.id).toBe("s1");
    expect(code(await users.getUser("nope"))).toBe("NOT_FOUND");
  });

  it("role change: audited first, never on self", async () => {
    expect(code(await sanctions.setUserRole({ userId: U, role: "moderator" }))).toBe("ok");
    expect(recordAudit).toHaveBeenCalledWith({ action: "set_role", targetType: "user", targetId: U, details: { role: "moderator" } });
    expect(order).toEqual(["audit", "write"]);
    expect(code(await sanctions.setUserRole({ userId: ADMIN, role: "user" }))).toBe("FORBIDDEN");
    expect(q.upsertRole).toHaveBeenCalledTimes(1);
  });

  it("suspend, ban and unban are audited with codes only", async () => {
    const input = { userId: U, kind: "ban" as const, reasonCode: "spam" as const, reason: "private text", endsAt: null };
    expect(code(await sanctions.sanctionUser(input))).toBe("ok");
    expect(recordAudit.mock.calls[0]?.[0]).toMatchObject({ action: "ban_user", details: { reason_code: "spam" } });
    expect(JSON.stringify(recordAudit.mock.calls)).not.toContain("private text");
    await sanctions.sanctionUser({ ...input, kind: "suspend", endsAt: "2027-01-01T00:00:00.000Z" });
    expect(recordAudit.mock.calls[1]?.[0]).toMatchObject({ action: "suspend_user" });
    expect(code(await sanctions.unbanUser({ userId: U, reason: "ok" }))).toBe("ok");
    expect(recordAudit.mock.calls[2]?.[0]).toMatchObject({ action: "unban_user" });
    expect(order).toEqual(["audit", "write", "audit", "write", "audit", "write"]);
  });

  it("stops when the audit fails, the user is missing or the caller is a moderator", async () => {
    recordAudit.mockResolvedValueOnce({ ok: false, error: { code: "FORBIDDEN" } });
    expect(code(await sanctions.unbanUser({ userId: U, reason: "x" }))).toBe("FORBIDDEN");
    profile.mockResolvedValueOnce({ data: null });
    expect(code(await sanctions.unbanUser({ userId: U, reason: "x" }))).toBe("NOT_FOUND");
    requireStaff.mockResolvedValueOnce({ ok: false, error: { code: "FORBIDDEN" } });
    expect(code(await sanctions.setUserRole({ userId: U, role: "admin" }))).toBe("FORBIDDEN");
    expect(q.liftSanctions).not.toHaveBeenCalled();
    expect(q.upsertRole).not.toHaveBeenCalled();
  });

  it("counts a just-created sanction as active despite a small DB clock lead", () => {
    const now = Date.parse("2026-01-01T00:00:00Z");
    const s = { id: "s9", kind: "ban", reasonCode: "other", reason: null, startsAt: "2026-01-01T00:00:01Z", endsAt: null, liftedAt: null };
    expect(users.activeSanction([s] as never, now)?.id).toBe("s9");
    expect(users.activeSanction([{ ...s, startsAt: "2026-01-01T00:01:00Z" }] as never, now)).toBeNull();
  });
});
