import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const svc = { startVerification: vi.fn(), uploadIdImage: vi.fn(), submitVerification: vi.fn() };
vi.mock("@/server/services/verification.service", () => svc);
const review = { decideVerification: vi.fn(), unlockVerification: vi.fn() };
vi.mock("@/server/services/admin-verification-decide.service", () => review);
const issueImageUrls = vi.fn();
vi.mock("@/server/services/admin-verification.service", () => ({ issueImageUrls: (...a: unknown[]) => issueImageUrls(...a) }));
const actions = await import("@/server/actions/verification.actions");
const { GET } = await import("@/app/api/admin/verification/[id]/images/route");

const RID = "22222222-2222-4222-8222-222222222222";
const okRes = { ok: true, data: {} };
const form = (entries: Record<string, string | Blob>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
};
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);

// AC-M1-31, AC-M1-33, AC-M1-38.
describe("verification actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const fn of [...Object.values(svc), ...Object.values(review)]) fn.mockResolvedValue(okRes);
  });

  it("start requires consent", async () => {
    expect((await actions.startVerification({})).ok).toBe(false);
    expect(svc.startVerification).not.toHaveBeenCalled();
    await actions.startVerification(form({ consent: "on" }));
    expect(svc.startVerification).toHaveBeenCalled();
  });

  it("upload rejects fake images before the service and passes real ones", async () => {
    const fake = await actions.uploadIdImage(form({ kind: "front", file: new File(["text"], "a.jpg", { type: "image/jpeg" }) }));
    expect(fake).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(svc.uploadIdImage).not.toHaveBeenCalled();
    await actions.uploadIdImage(form({ kind: "selfie", file: new File([PNG], "a.png", { type: "image/png" }) }));
    expect(svc.uploadIdImage).toHaveBeenCalledWith(expect.objectContaining({ kind: "selfie", imageKind: "png" }));
  });

  it("decide validates before calling the service; unlock needs a reason", async () => {
    expect((await actions.decideVerification({ requestId: RID, decision: "approve", registerNumber: "x" })).ok).toBe(false);
    expect(review.decideVerification).not.toHaveBeenCalled();
    await actions.decideVerification({ requestId: RID, decision: "approve", registerNumber: "уб90010112" });
    expect(review.decideVerification).toHaveBeenCalledWith(expect.objectContaining({ registerNumber: "УБ90010112" }));
    expect((await actions.unlockVerification({ userId: RID, reason: "" })).ok).toBe(false);
  });

  it("a thrown service error becomes INTERNAL", async () => {
    review.decideVerification.mockRejectedValue(new Error("boom with secret"));
    const res = await actions.decideVerification({ requestId: RID, decision: "reject", reasonCode: "blurry" });
    expect(res).toMatchObject({ ok: false, error: { code: "INTERNAL" } });
    expect(JSON.stringify(res)).not.toContain("secret");
  });
});

describe("images route", () => {
  const call = () => GET(new NextRequest(`https://x/api/admin/verification/${RID}/images`), { params: Promise.resolve({ id: RID }) });

  it("returns the URLs uncached, and 403 for non-staff", async () => {
    issueImageUrls.mockResolvedValue({ ok: true, data: { frontUrl: "f", selfieUrl: "s", expiresInSec: 300 } });
    const res = await call();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect((await res.json()).data.expiresInSec).toBe(300);
    issueImageUrls.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN", message: "x" } });
    expect((await call()).status).toBe(403);
  });
});
