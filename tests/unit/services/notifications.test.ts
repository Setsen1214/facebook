import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCursor } from "@/lib/cursor";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/notifications.service");

const ACTOR = "22222222-2222-4222-8222-222222222222";
const id = (n: number) => `99999999-9999-4999-8999-${String(n).padStart(12, "0")}`;
const ts = (n: number) => `2026-12-04T01:${String(59 - n).padStart(2, "0")}:00+00:00`;
const row = (n: number, actor: string | null = ACTOR) => ({
  id: id(n), type: actor ? "like" : "system", actor_id: actor, target_type: "post", target_id: id(100), read_at: null, created_at: ts(n),
});

// AC-M2-17: own notifications, newest first, actors with badge, unread count, mark read.
describe("notifications.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("profiles", { data: [{ id: ACTOR, handle: "a", display_name: "A", avatar_path: null }] }).on("verified_public", { data: [] });
  });

  it("lists newest first with actors; moderation rows have no actor", async () => {
    f.on("notifications", { data: [...Array.from({ length: 10 }, (_, i) => row(i)), row(10, null)] });
    const res = await svc.listNotifications({ cursor: null, limit: 10 });
    if (!res.ok) throw new Error("expected ok");
    expect(res.data.items[0]).toMatchObject({ type: "like", actor: { handle: "a" }, targetType: "post" });
    expect(decodeCursor(res.data.nextCursor)).toEqual({ ts: ts(9), id: id(9) });
    expect(f.argsOf("notifications", "limit")[0]).toEqual([11]);
    f.on("notifications", { data: [row(1, null)] });
    expect(await svc.listNotifications({ cursor: { ts: ts(0), id: id(0) }, limit: 10 })).toMatchObject({ ok: true, data: { items: [{ actor: null }], nextCursor: null } });
    expect(f.argsOf("notifications", "or").at(-1)).toEqual([`created_at.lt."${ts(0)}",and(created_at.eq."${ts(0)}",id.lt.${id(0)})`]);
  });

  it("a moderation notification carries the staff reason (AC-M2-21)", async () => {
    f.on("notifications", { data: [row(1, null), row(2)] }).on("posts", { data: [{ id: id(100), moderation_reason: "Спам" }] });
    const res = await svc.listNotifications({ cursor: null, limit: 10 });
    expect(res).toMatchObject({ ok: true, data: { items: [{ type: "system", detail: "Спам" }, { type: "like", detail: null }] } });
  });

  it("counts unread rows", async () => {
    f.on("notifications", { count: 3 });
    expect(await svc.unreadCount()).toEqual({ ok: true, data: { unread: 3 } });
  });

  it("marks given ids, or all unread, as read", async () => {
    f.on("notifications", { data: [{ id: id(1) }] });
    expect(await svc.markNotificationsRead([id(1)])).toEqual({ ok: true, data: { updated: 1 } });
    expect(f.argsOf("notifications", "in")[0]).toEqual(["id", [id(1)]]);
    await svc.markNotificationsRead();
    expect(f.argsOf("notifications", "in")).toHaveLength(1);
    expect(f.argsOf("notifications", "is")).toEqual([["read_at", null], ["read_at", null]]);
  });

  it("needs a session", async () => {
    f.signOut();
    expect(code(await svc.unreadCount())).toBe("UNAUTHENTICATED");
  });
});
