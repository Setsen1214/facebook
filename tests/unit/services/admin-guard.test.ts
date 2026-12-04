import { beforeEach, describe, expect, it, vi } from "vitest";
import { staffAllows } from "@/lib/admin-session";

vi.mock("server-only", () => ({}));
const getClaims = vi.fn();
const fetchSessionState = vi.fn();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => ({ auth: { getClaims } }) }));
vi.mock("@/server/db/queries/profiles", () => ({ fetchSessionState: (...a: unknown[]) => fetchSessionState(...a) }));
const checkAdminSession = vi.fn();
vi.mock("@/server/services/admin-session.service", () => ({ checkAdminSession: (...a: unknown[]) => checkAdminSession(...a) }));

const { requireStaff } = await import("@/server/services/admin-guard.service");

const claims = (extra: Record<string, unknown> = {}) => ({ data: { claims: { sub: "s1", aal: "aal2", amr: [{ method: "totp", timestamp: 100 }], ...extra } } });
const state = (role: string, extra: Record<string, unknown> = {}) => ({ space: "main", status: "active", role, sanctioned: false, ...extra });

// AC-M1-13, AC-M1-14, AC-M1-15, AC-M1-42: role from the DB, AAL2 required, admin-only levels.
describe("admin-guard.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getClaims.mockResolvedValue(claims());
    fetchSessionState.mockResolvedValue(state("admin"));
    checkAdminSession.mockResolvedValue(true);
  });

  it("allows an admin at AAL2 and returns the TOTP time", async () => {
    expect(await requireStaff("admin")).toEqual({ ok: true, data: { userId: "s1", role: "admin", aal2AtSec: 100 } });
  });

  it("applies the 8-hour admin session rule (AC-M1-16)", async () => {
    checkAdminSession.mockResolvedValue(false);
    expect(await requireStaff()).toMatchObject({ error: { code: "UNAUTHENTICATED" } });
    expect(checkAdminSession).toHaveBeenCalledWith("s1", 100, expect.any(Number));
  });

  it("needs a session", async () => {
    getClaims.mockResolvedValue({ data: null });
    expect(await requireStaff()).toMatchObject({ error: { code: "UNAUTHENTICATED" } });
  });

  it("forbids users, even with a role claim in metadata", async () => {
    getClaims.mockResolvedValue(claims({ user_metadata: { role: "admin" }, app_metadata: { role: "admin" } }));
    fetchSessionState.mockResolvedValue(state("user"));
    expect(await requireStaff()).toMatchObject({ error: { code: "FORBIDDEN" } });
  });

  it("asks staff at AAL1 for MFA, before revealing admin-only pages", async () => {
    getClaims.mockResolvedValue(claims({ aal: "aal1" }));
    fetchSessionState.mockResolvedValue(state("moderator"));
    expect(await requireStaff("admin")).toMatchObject({ error: { code: "MFA_REQUIRED" } });
  });

  it("forbids moderators on admin-only actions", async () => {
    fetchSessionState.mockResolvedValue(state("moderator"));
    expect(await requireStaff("admin")).toMatchObject({ error: { code: "FORBIDDEN" } });
    expect(await requireStaff("moderator")).toMatchObject({ ok: true, data: { role: "moderator" } });
  });

  it("forbids sanctioned, inactive or unreadable staff", async () => {
    for (const s of [state("admin", { sanctioned: true }), state("admin", { status: "deactivated" }), null]) {
      fetchSessionState.mockResolvedValue(s);
      expect(await requireStaff()).toMatchObject({ error: { code: "FORBIDDEN" } });
    }
  });

  it("staffAllows: admin implies moderator", () => {
    expect(staffAllows("admin", "admin")).toBe(true);
    expect(staffAllows("admin", "moderator")).toBe(true);
    expect(staffAllows("moderator", "admin")).toBe(false);
    expect(staffAllows("user", "moderator")).toBe(false);
    expect(staffAllows(undefined, "moderator")).toBe(false);
  });
});
