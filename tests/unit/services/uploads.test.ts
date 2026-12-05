import { beforeEach, describe, expect, it, vi } from "vitest";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const { uploadImage } = await import("@/server/actions/uploads.actions");

const UID = "11111111-1111-4111-8111-111111111111";
const CONV = "33333333-3333-4333-8333-333333333333";
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0];
const file = (bytes: number[], type = "image/png", size?: number) => {
  const body = size ? new Uint8Array(size).fill(0).map((_, i) => bytes[i] ?? 0) : new Uint8Array(bytes);
  return new File([body], "x.png", { type });
};
const form = (fields: Record<string, string | Blob>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return fd;
};
const pathOf = (r: Awaited<ReturnType<typeof uploadImage>>) => (r.ok ? r.data.path : "");

// AC-M2-04, AC-M1-31: one image per call, size, type, magic bytes, path rules.
describe("uploads (service + action)", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:is_verified", { data: true }).on("rpc:can_send_message", { data: true }).on("storage:upload", {});
  });

  it("stores post, product and avatar images under the caller's folder", async () => {
    expect(pathOf(await uploadImage(form({ kind: "post", file: file(PNG) })))).toMatch(new RegExp(`^posts/${UID}/[0-9a-f-]{36}\\.png$`));
    expect(pathOf(await uploadImage(form({ kind: "product", file: file(PNG) })))).toMatch(new RegExp(`^products/${UID}/`));
    expect(pathOf(await uploadImage(form({ kind: "avatar", file: file(PNG) })))).toMatch(new RegExp(`^${UID}/[0-9a-f-]{36}\\.png$`));
    const buckets = f.callsTo("storage:upload").map((c) => c.ops[0]?.[1][0]);
    expect(buckets).toEqual(["media-public", "media-public", "avatars"]);
  });

  it("rejects bytes that are not an image even with an image type", async () => {
    expect(code(await uploadImage(form({ kind: "post", file: file([0x3c, 0x73, 0x63]) })))).toBe("VALIDATION");
    expect(code(await uploadImage(form({ kind: "post", file: file(PNG, "text/html") })))).toBe("VALIDATION");
    expect(f.callsTo("storage:upload")).toHaveLength(0);
  });

  it("enforces the size per kind", async () => {
    expect(code(await uploadImage(form({ kind: "avatar", file: file(PNG, "image/png", 1024 * 1024 + 1) })))).toBe("VALIDATION");
    expect(code(await uploadImage(form({ kind: "post", file: file(PNG, "image/png", 4 * 1024 * 1024 + 1) })))).toBe("VALIDATION");
    expect(code(await uploadImage(form({ kind: "post", file: file(PNG, "image/png", 4 * 1024 * 1024) })))).toBe("ok");
  });

  it("post images need a verified user; avatars do not", async () => {
    f.on("rpc:is_verified", { data: false });
    expect(code(await uploadImage(form({ kind: "post", file: file(PNG) })))).toBe("NOT_VERIFIED");
    expect(code(await uploadImage(form({ kind: "avatar", file: file(PNG) })))).toBe("ok");
  });

  it("dm images need a conversation the caller can send to", async () => {
    expect(code(await uploadImage(form({ kind: "dm", file: file(PNG) })))).toBe("VALIDATION");
    expect(pathOf(await uploadImage(form({ kind: "dm", conversationId: CONV, file: file(PNG) })))).toMatch(new RegExp(`^${CONV}/`));
    f.on("rpc:can_send_message", { data: false });
    expect(code(await uploadImage(form({ kind: "dm", conversationId: CONV, file: file(PNG) })))).toBe("FORBIDDEN");
  });

  it("listing images go to listings/<uid>/; scam evidence to scam-evidence/<reportId>/", async () => {
    expect(pathOf(await uploadImage(form({ kind: "listing", file: file(PNG) })))).toMatch(new RegExp(`^listings/${UID}/[0-9a-f-]{36}\\.png$`));
    expect(code(await uploadImage(form({ kind: "scam_evidence", file: file(PNG) })))).toBe("VALIDATION");
    expect(pathOf(await uploadImage(form({ kind: "scam_evidence", reportId: CONV, file: file(PNG) })))).toMatch(new RegExp(`^${CONV}/[0-9a-f-]{36}\\.png$`));
    const buckets = f.callsTo("storage:upload").map((c) => c.ops[0]?.[1][0]);
    expect(buckets).toEqual(["media-public", "scam-evidence"]);
    f.on("rpc:is_verified", { data: false });
    expect(code(await uploadImage(form({ kind: "listing", file: file(PNG) })))).toBe("NOT_VERIFIED");
  });

  it("needs a session; a refused upload is FORBIDDEN", async () => {
    f.signOut();
    expect(code(await uploadImage(form({ kind: "avatar", file: file(PNG) })))).toBe("UNAUTHENTICATED");
    f.reset();
    f.on("storage:upload", { error: { message: "denied" } });
    expect(code(await uploadImage(form({ kind: "avatar", file: file(PNG) })))).toBe("FORBIDDEN");
  });
});
