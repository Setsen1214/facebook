import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const claims = vi.fn();
const db = { auth: { getClaims: () => claims() } };
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => db }));
const session = vi.fn();
vi.mock("@/server/db/queries/profiles", () => ({ fetchSessionState: () => session() }));
const q = {
  selectMyVerification: vi.fn(), selectMyLatestRequest: vi.fn(), insertConsent: vi.fn(), insertDraft: vi.fn(), submitDraft: vi.fn(),
};
vi.mock("@/server/db/queries/verification", () => q);
const uploadObject = vi.fn();
vi.mock("@/server/db/storage", () => ({ ID_DOCS_BUCKET: "id-docs", uploadObject: (...a: unknown[]) => uploadObject(...a) }));
const checkLimit = vi.fn();
vi.mock("@/server/services/rate-limit.service", () => ({
  checkLimit: (...a: unknown[]) => checkLimit(...a),
  rateLimited: () => ({ ok: false, error: { code: "RATE_LIMITED" } }),
}));
const svc = await import("@/server/services/verification.service");

const UID = "11111111-1111-4111-8111-111111111111";
const RID = "22222222-2222-4222-8222-222222222222";
const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);
const draft = { id: RID, status: "pending", submitted_at: null, reason_code: null, reason_note: null };

// AC-M1-30, AC-M1-32, AC-M1-36: consent, one pending request, locked users, 5 per day.
describe("verification.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    claims.mockResolvedValue({ data: { claims: { sub: UID } } });
    session.mockResolvedValue({ space: "main", status: "active", role: "user", sanctioned: false });
    q.selectMyVerification.mockResolvedValue(null);
    q.selectMyLatestRequest.mockResolvedValue(null);
    q.insertDraft.mockResolvedValue(RID);
    q.submitDraft.mockResolvedValue(null);
    uploadObject.mockResolvedValue(true);
    checkLimit.mockResolvedValue({ allowed: true, remaining: 4, retryAfterSec: 0 });
  });

  it("needs a session and the Main space", async () => {
    claims.mockResolvedValue({ data: null });
    expect(code(await svc.startVerification())).toBe("UNAUTHENTICATED");
    claims.mockResolvedValue({ data: { claims: { sub: UID } } });
    session.mockResolvedValue({ space: "teen" });
    expect(code(await svc.startVerification())).toBe("FORBIDDEN");
  });

  it("start logs the consent and opens a draft; a draft is reused", async () => {
    expect(await svc.startVerification()).toEqual({ ok: true, data: { requestId: RID } });
    expect(q.insertConsent).toHaveBeenCalledWith(db, UID, expect.any(String));
    q.selectMyLatestRequest.mockResolvedValue(draft);
    q.insertConsent.mockClear();
    expect(await svc.startVerification()).toEqual({ ok: true, data: { requestId: RID } });
    expect(q.insertConsent).not.toHaveBeenCalled();
  });

  it("pending or approved gives CONFLICT, locked gives FORBIDDEN", async () => {
    q.selectMyLatestRequest.mockResolvedValue({ ...draft, submitted_at: "2026-12-01T00:00:00Z" });
    expect(code(await svc.startVerification())).toBe("CONFLICT");
    expect(code(await svc.submitVerification("a", "b"))).toBe("CONFLICT");
    q.selectMyVerification.mockResolvedValue({ verified: false, locked: true, rejection_count: 3 });
    expect(code(await svc.startVerification())).toBe("FORBIDDEN");
    expect(code(await svc.submitVerification("a", "b"))).toBe("FORBIDDEN");
    q.selectMyVerification.mockResolvedValue({ verified: true, locked: false, rejection_count: 0 });
    expect((await svc.getStatus()).ok && (await svc.getStatus())).toMatchObject({ data: { state: "approved" } });
  });

  it("uploads into <uid>/<request_id>/ with the detected type, only into a draft", async () => {
    const image = { kind: "front" as const, bytes: new Uint8Array([1]), imageKind: "png" as const };
    expect(code(await svc.uploadIdImage(image))).toBe("CONFLICT");
    q.selectMyLatestRequest.mockResolvedValue(draft);
    const res = await svc.uploadIdImage(image);
    expect(res.ok && res.data.path).toMatch(new RegExp(`^${UID}/${RID}/front-[0-9a-f]{8}\\.png$`));
    expect(uploadObject).toHaveBeenCalledWith(db, "id-docs", expect.any(String), image.bytes, "image/png");
  });

  it("submit is rate limited and maps DB errors", async () => {
    q.selectMyLatestRequest.mockResolvedValue(draft);
    expect(await svc.submitVerification("f", "s")).toEqual({ ok: true, data: { requestId: RID } });
    expect(checkLimit).toHaveBeenCalledWith("verification_submit", "self", db);
    q.submitDraft.mockResolvedValue("22023");
    expect(code(await svc.submitVerification("f", "s"))).toBe("VALIDATION");
    checkLimit.mockResolvedValue({ allowed: false, remaining: 0, retryAfterSec: 60 });
    expect(code(await svc.submitVerification("f", "s"))).toBe("RATE_LIMITED");
  });

  it("shows the rejection reason", async () => {
    q.selectMyLatestRequest.mockResolvedValue({ ...draft, status: "rejected", reason_code: "blurry" });
    q.selectMyVerification.mockResolvedValue({ verified: false, locked: false, rejection_count: 1 });
    expect(await svc.getStatus()).toMatchObject({ ok: true, data: { state: "rejected", reasonCode: "blurry", rejectionCount: 1 } });
  });
});
