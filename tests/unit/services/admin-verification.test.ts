import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCursor } from "@/lib/cursor";

vi.mock("server-only", () => ({}));
const PEPPER = "unit-test-pepper-0123456789";
vi.mock("@/config/env", () => ({ getEnv: () => ({ ID_HMAC_PEPPER: PEPPER }) }));
const requireStaff = vi.fn();
vi.mock("@/server/services/admin-guard.service", () => ({ requireStaff: (...a: unknown[]) => requireStaff(...a) }));
const recordAudit = vi.fn();
vi.mock("@/server/services/audit.service", () => ({ recordAudit: (...a: unknown[]) => recordAudit(...a) }));
const rpc = vi.fn();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => ({ rpc }) }));
vi.mock("@/server/db/service-client", () => ({ getServiceClient: () => ({ service: true }) }));
const qq = { selectQueue: vi.fn(), selectReviewRow: vi.fn(), selectPersonOf: vi.fn(), markImagesPurged: vi.fn() };
vi.mock("@/server/db/queries/admin-verification", () => qq);
const st = { signedUrls: vi.fn(), removeFolder: vi.fn() };
vi.mock("@/server/db/storage", () => ({ ID_DOCS_BUCKET: "id-docs", ...st }));
const view = await import("@/server/services/admin-verification.service");
const decide = await import("@/server/services/admin-verification-decide.service");

const RID = "22222222-2222-4222-8222-222222222222";
const row = { id: RID, user_id: "u1", status: "pending", submitted_at: "2026-12-01T00:00:00Z", front_path: "u1/r/front-1.png", selfie_path: "u1/r/selfie-1.png", flagged_duplicate: false };
const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);

// AC-M1-33..38.
describe("admin verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireStaff.mockResolvedValue({ ok: true, data: { userId: "mod", role: "moderator" } });
    qq.selectReviewRow.mockResolvedValue(row);
    recordAudit.mockResolvedValue({ ok: true, data: { id: "a" } });
    st.signedUrls.mockResolvedValue(["https://f", "https://s"]);
    st.removeFolder.mockResolvedValue(true);
    rpc.mockResolvedValue({ data: { result: "approved" }, error: null });
  });

  it("queue and detail need staff", async () => {
    requireStaff.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN" } });
    expect(code(await view.listQueue({ cursor: null, limit: 10 }))).toBe("FORBIDDEN");
    expect(code(await view.getReview(RID))).toBe("FORBIDDEN");
  });

  it("the queue is a cursor list keyed on (submitted_at, id) (AC-M6-13)", async () => {
    const item = (n: number) => ({ id: `${RID.slice(0, -2)}${String(n).padStart(2, "0")}`, userId: "u", displayName: "Бат", submittedAt: `2026-12-01T00:00:${String(n).padStart(2, "0")}Z` });
    qq.selectQueue.mockResolvedValue(Array.from({ length: 11 }, (_, i) => item(i)));
    const res = await view.listQueue({ cursor: null, limit: 10 });
    if (!res.ok) throw new Error("expected ok");
    expect(res.data.items).toHaveLength(10);
    const next = decodeCursor(res.data.nextCursor);
    expect(next).toEqual({ ts: item(9).submittedAt, id: item(9).id });
    expect(qq.selectQueue.mock.calls[0]?.slice(1)).toEqual([null, 11]);
    qq.selectQueue.mockResolvedValue([item(10)]);
    expect(await view.listQueue({ cursor: next, limit: 10 })).toEqual({ ok: true, data: { items: [item(10)], nextCursor: null } });
    expect(qq.selectQueue.mock.calls[1]?.slice(1)).toEqual([next, 11]);
  });

  it("issues 5-minute signed URLs only after a view_id_images audit row", async () => {
    expect(await view.issueImageUrls(RID)).toEqual({ ok: true, data: { frontUrl: "https://f", selfieUrl: "https://s", expiresInSec: 300 } });
    expect(recordAudit).toHaveBeenCalledWith({ action: "view_id_images", targetType: "verification_request", targetId: RID });
    expect(st.signedUrls).toHaveBeenCalledWith({ service: true }, "id-docs", [row.front_path, row.selfie_path], 300);
    recordAudit.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN" } });
    expect(code(await view.issueImageUrls(RID))).toBe("FORBIDDEN");
  });

  it("refuses images of decided, own or unknown requests", async () => {
    qq.selectReviewRow.mockResolvedValue({ ...row, status: "approved", front_path: null, selfie_path: null });
    expect(code(await view.issueImageUrls(RID))).toBe("CONFLICT");
    qq.selectReviewRow.mockResolvedValue({ ...row, user_id: "mod" });
    expect(code(await view.issueImageUrls(RID))).toBe("FORBIDDEN");
    expect(code(await view.issueImageUrls("bad"))).toBe("NOT_FOUND");
    expect(recordAudit).not.toHaveBeenCalled();
  });

  it("approve sends the peppered HMAC, never the plain number, then deletes the images", async () => {
    const res = await decide.decideVerification({ requestId: RID, decision: "approve", registerNumber: "УБ90010112" });
    expect(res).toEqual({ ok: true, data: { result: "approved" } });
    const expected = createHmac("sha256", PEPPER).update("register:УБ90010112").digest("hex");
    const args = rpc.mock.calls[0]![1] as Record<string, unknown>;
    expect(args.p_hmac).toBe(`\\x${expected}`);
    expect(JSON.stringify(args)).not.toContain("90010112");
    expect(st.removeFolder).toHaveBeenCalledWith({ service: true }, "id-docs", `u1/${RID}`);
    expect(qq.markImagesPurged).toHaveBeenCalledWith({ service: true }, RID);
  });

  it("a failed delete leaves the retry marker for the cron", async () => {
    st.removeFolder.mockResolvedValue(false);
    expect(code(await decide.decideVerification({ requestId: RID, decision: "reject", reasonCode: "blurry", registerNumber: null }))).toBe("ok");
    expect(qq.markImagesPurged).not.toHaveBeenCalled();
  });

  it("duplicate gives CONFLICT and keeps the images; own request and DB errors map", async () => {
    rpc.mockResolvedValue({ data: { result: "duplicate" }, error: null });
    expect(code(await decide.decideVerification({ requestId: RID, decision: "approve", registerNumber: "УБ90010112" }))).toBe("CONFLICT");
    expect(st.removeFolder).not.toHaveBeenCalled();
    rpc.mockResolvedValue({ data: null, error: { code: "P0002" } });
    expect(code(await decide.decideVerification({ requestId: RID, decision: "reject", reasonCode: "blurry", registerNumber: null }))).toBe("CONFLICT");
    qq.selectReviewRow.mockResolvedValue({ ...row, user_id: "mod" });
    expect(code(await decide.decideVerification({ requestId: RID, decision: "reject", reasonCode: "blurry", registerNumber: null }))).toBe("FORBIDDEN");
  });

  it("unlock is admin only and maps a missing lock to NOT_FOUND", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    expect(code(await decide.unlockVerification({ userId: RID, reason: "Шалгасан" }))).toBe("ok");
    expect(requireStaff).toHaveBeenCalledWith("admin");
    rpc.mockResolvedValue({ data: null, error: { code: "P0002" } });
    expect(code(await decide.unlockVerification({ userId: RID, reason: "Шалгасан" }))).toBe("NOT_FOUND");
  });
});
