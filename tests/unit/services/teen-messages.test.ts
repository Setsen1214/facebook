import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendTeenMessageSchema } from "@/server/validators/teen-content.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
vi.mock("@/server/services/flags.service", () => ({ isFeatureOn: async () => true }));
const svc = await import("@/server/services/teen-messages.service");

const UID = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "77777777-7777-4777-8777-777777777777";
const allow = { data: { allowed: true, remaining: 9, retry_after_sec: 0 } };
const msg = { id: "m1", conversation_id: C, sender_id: UID, body: "Сайн уу", image_path: null, read_at: null, deleted_at: null, created_at: "2026-12-07" };

// T-M5-20 (AC-M5-11): accepted friends only, dm_allowed, rate limited, text only.
describe("teen-messages.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:my_space", { data: "teen" }).on("rpc:check_rate_limit", allow);
  });

  it("opens a teen conversation through the DB function", async () => {
    f.on("rpc:open_teen_conversation", { data: C });
    expect(await svc.openTeenConversation(B)).toEqual({ ok: true, data: { conversationId: C } });
    f.on("rpc:open_teen_conversation", { error: { message: "open_teen_conversation: not_allowed", code: "42501" } });
    expect(code(await svc.openTeenConversation(B))).toBe("FORBIDDEN");
  });

  it("sends text only, counting the teen_message limit; RLS refusal is FORBIDDEN", async () => {
    expect(sendTeenMessageSchema.safeParse({ conversationId: C, body: "" }).success).toBe(false);
    f.on("messages", { data: msg });
    expect(await svc.sendTeenMessage({ conversationId: C, body: "Сайн уу" })).toMatchObject({ ok: true, data: { id: "m1" } });
    expect(f.argsOf("messages", "insert")[0]).toEqual([{ conversation_id: C, body: "Сайн уу", image_path: null }]);
    expect(f.argsOf("rpc:check_rate_limit", "args")[0]).toEqual([{ scope: "teen_message", subject: "self", window_sec: 60, max: 20 }]);
    f.on("messages", { error: { code: "42501" } });
    expect(code(await svc.sendTeenMessage({ conversationId: C, body: "x" }))).toBe("FORBIDDEN");
  });

  it("is absent for Main accounts (parents included)", async () => {
    f.on("rpc:my_space", { data: "main" });
    expect(code(await svc.sendTeenMessage({ conversationId: C, body: "x" }))).toBe("NOT_FOUND");
    expect(code(await svc.listTeenConversations())).toBe("NOT_FOUND");
  });

  it("lists teen conversations with peer names", async () => {
    f.on("conversations", { data: [{ id: C, user_lo: UID, user_hi: B, last_message_at: null }] }).on("teen_profiles", { data: [{ user_id: B, display_name: "Бат" }] });
    expect(await svc.listTeenConversations()).toEqual({ ok: true, data: [{ id: C, peerId: B, peerName: "Бат", lastMessageAt: null }] });
    expect(f.argsOf("conversations", "eq")[0]).toEqual(["kind", "teen"]);
    expect(readFileSync("src/server/services/teen-messages.service.ts", "utf8")).not.toMatch(/service-client|getServiceClient/);
  });
});
