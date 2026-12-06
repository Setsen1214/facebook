import { beforeEach, describe, expect, it, vi } from "vitest";
import { encodeCursor } from "@/lib/cursor";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const msgs = await import("@/server/services/messages.service");
const convs = await import("@/server/services/conversations.service");

const UID = "11111111-1111-4111-8111-111111111111";
const PEER = "22222222-2222-4222-8222-222222222222";
const CONV = "33333333-3333-4333-8333-333333333333";
const IMG = `${CONV}/44444444-4444-4444-8444-444444444444.jpg`;
const id = (n: number) => `99999999-9999-4999-8999-${String(n).padStart(12, "0")}`;
const row = (n: number, over: Record<string, unknown> = {}) => ({
  id: id(n), conversation_id: CONV, sender_id: UID, body: `m${n}`, image_path: null, read_at: null, deleted_at: null,
  created_at: `2026-12-04T01:00:${String(60 - n).padStart(2, "0")}+00:00`, ...over,
});
const allow = { data: { allowed: true, remaining: 29, retry_after_sec: 0 } };
const openErr = (key: string) => ({ error: { code: "42501", message: `open_conversation: ${key}` } });

// AC-M2-22 (open rules), AC-M2-23 (images, read), AC-M2-26 (unverified), AC-M2-27 (30/min).
describe("messages and conversations services", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:is_verified", { data: true }).on("rpc:check_rate_limit", allow);
    f.on("storage:createSignedUrls", { data: [{ path: IMG, signedUrl: "https://signed/x" }] });
  });

  it("sends a message with an image and a signed URL", async () => {
    f.on("messages", { data: row(1, { image_path: IMG }) });
    expect(await msgs.sendMessage({ conversationId: CONV, body: undefined, imagePath: IMG })).toMatchObject({ ok: true, data: { imageUrl: "https://signed/x" } });
    expect(f.argsOf("storage:createSignedUrls", "args")[0]).toEqual([[IMG], 600]); // review L2: 10 minutes
    expect(f.argsOf("messages", "insert")[0]).toEqual([{ conversation_id: CONV, body: null, image_path: IMG }]);
    expect(f.argsOf("rpc:check_rate_limit", "args")[0]).toEqual([{ scope: "message", subject: "self", window_sec: 60, max: 30 }]);
  });

  it("unverified senders get NOT_VERIFIED; RLS refusal (block, teen, outsider) is FORBIDDEN", async () => {
    f.on("rpc:is_verified", { data: false });
    expect(code(await msgs.sendMessage({ conversationId: CONV, body: "сайн" }))).toBe("NOT_VERIFIED");
    expect(code(await convs.openConversation(PEER))).toBe("NOT_VERIFIED");
    f.on("rpc:is_verified", { data: true }).on("messages", { error: { code: "42501" } });
    expect(code(await msgs.sendMessage({ conversationId: CONV, body: "сайн" }))).toBe("FORBIDDEN");
  });

  it("maps open_conversation errors to stable codes", async () => {
    f.on("rpc:open_conversation", { data: CONV });
    expect(await convs.openConversation(PEER)).toEqual({ ok: true, data: { conversationId: CONV } });
    const cases: [string, string][] = [["not_verified", "NOT_VERIFIED"], ["age_rule", "AGE_RESTRICTED"], ["blocked", "FORBIDDEN"], ["not_allowed", "FORBIDDEN"]];
    for (const [key, expected] of cases) {
      f.on("rpc:open_conversation", openErr(key));
      expect(code(await convs.openConversation(PEER))).toBe(expected);
    }
  });

  it("lists messages newest first with a cursor to older ones", async () => {
    f.on("messages", { data: Array.from({ length: 11 }, (_, i) => row(i + 1)) });
    const res = await msgs.listMessages({ conversationId: CONV, cursor: null, limit: 10 });
    if (!res.ok) throw new Error("expected ok");
    expect(res.data.items).toHaveLength(10);
    expect(res.data.nextCursor).toBe(encodeCursor({ ts: row(10).created_at, id: id(10) }));
    expect(f.argsOf("messages", "order")[0]).toEqual(["created_at", { ascending: false }]);
  });

  it("markRead updates only the peer's unread messages", async () => {
    f.on("messages", { data: [{ id: id(1) }, { id: id(2) }] });
    expect(await msgs.markRead(CONV)).toEqual({ ok: true, data: { updated: 2 } });
    expect(f.argsOf("messages", "neq")[0]).toEqual(["sender_id", UID]);
    expect(f.argsOf("messages", "is")[0]).toEqual(["read_at", null]);
  });

  it("a blocked conversation stays listed with blocked = true", async () => {
    f.on("conversations", { data: [{ id: CONV, user_lo: UID, user_hi: PEER, last_message_at: null, created_at: "2026-12-04T00:00:00Z" }] });
    f.on("profiles", { data: [] }).on("verified_public", { data: [] }).on("messages", { data: [] }).on("rpc:is_blocked_between", { data: true });
    const res = await convs.listConversations();
    expect(res).toMatchObject({ ok: true, data: [{ id: CONV, peer: { id: PEER }, blocked: true, unread: 0 }] });
  });

  it("chat header says whether the caller may send", async () => {
    f.on("rpc:conversation_peer", { data: PEER }).on("rpc:is_blocked_between", { data: true }).on("rpc:can_send_message", { data: false });
    f.on("profiles", { data: [] }).on("verified_public", { data: [] }).on("messages", { data: [] });
    expect(await convs.getConversation(CONV)).toMatchObject({ ok: true, data: { blocked: true, canSend: false } });
    f.on("rpc:conversation_peer", { data: null });
    expect(code(await convs.getConversation(CONV))).toBe("NOT_FOUND");
  });
});
