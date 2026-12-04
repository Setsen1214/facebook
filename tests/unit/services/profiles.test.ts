import { beforeEach, describe, expect, it, vi } from "vitest";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/profiles.service");
const { updateProfile } = await import("@/server/actions/profile.actions");

const UID = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const AVATAR = `${UID}/44444444-4444-4444-8444-444444444444.webp`;
const row = { id: UID, handle: "bat", display_name: "Бат", avatar_path: AVATAR, bio: null, city: "УБ", created_at: "2026-12-01T00:00:00Z" };

// AC-M2-01: owner edits name, bio, city, avatar; handle never written; avatar in own folder.
describe("profiles.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("profiles", { data: { id: UID } }, { data: row }).on("verified_public", { data: [{ user_id: UID }] });
  });

  it("updates only the editable columns of the caller", async () => {
    const res = await updateProfile({ displayName: "Бат", bio: "", city: "УБ", avatarPath: AVATAR });
    expect(res).toMatchObject({ ok: true, data: { handle: "bat", verified: true, avatarUrl: `https://cdn.test/avatars/${AVATAR}`, bio: null } });
    const [patch] = f.argsOf("profiles", "update")[0] as [Record<string, unknown>];
    expect(Object.keys(patch).sort()).toEqual(["avatar_path", "bio", "city", "display_name"]);
    expect(f.argsOf("profiles", "eq")[0]).toEqual(["id", UID]);
  });

  it("keeps the avatar when avatarPath is not given", async () => {
    await svc.updateProfile({ displayName: "Бат", bio: null, city: null });
    const [patch] = f.argsOf("profiles", "update")[0] as [Record<string, unknown>];
    expect(patch).not.toHaveProperty("avatar_path");
  });

  it("rejects an avatar outside the caller's folder and invalid input", async () => {
    const other = `${OTHER}/44444444-4444-4444-8444-444444444444.webp`;
    expect(code(await svc.updateProfile({ displayName: "Бат", bio: null, city: null, avatarPath: other }))).toBe("VALIDATION");
    expect(code(await updateProfile({ displayName: "Б", bio: "x".repeat(301) }))).toBe("VALIDATION");
    expect(f.argsOf("profiles", "update")).toHaveLength(0);
  });

  it("an update refused by RLS is FORBIDDEN; no session is UNAUTHENTICATED", async () => {
    f.on("profiles", { data: null });
    expect(code(await svc.updateProfile({ displayName: "Бат", bio: null, city: null }))).toBe("FORBIDDEN");
    f.signOut();
    expect(code(await svc.updateProfile({ displayName: "Бат", bio: null, city: null }))).toBe("UNAUTHENTICATED");
  });

  it("profile view carries the viewer's relations; hidden profiles are NOT_FOUND", async () => {
    f.on("profiles", { data: { ...row, id: OTHER } }).on("follows", { data: [{}] }, { data: [] });
    f.on("mutes", { data: [] }).on("blocks", { data: [] });
    const res = await svc.getProfileByHandle("bat");
    expect(res).toMatchObject({ ok: true, data: { id: OTHER, isSelf: false, following: true, followsMe: false, muted: false, blockedByMe: false } });
    f.on("profiles", { data: null });
    expect(code(await svc.getProfileByHandle("nobody"))).toBe("NOT_FOUND");
  });
});
