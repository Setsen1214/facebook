import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requestFriendSchema } from "@/server/validators/teen.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/teen-friends.service");

const UID = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";
const allow = { data: { allowed: true, remaining: 9, retry_after_sec: 0 } };

// T-M5-18 (AC-M5-09, AC-M5-10): exact handle code or shared group only; rate limited.
describe("teen-friends.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:check_rate_limit", allow).on("rpc:teen_request_friend", { data: "fr1" });
  });

  it("accepts only an exact 8-character code or a user id", () => {
    expect(requestFriendSchema.parse({ handleCode: " abcd2345 " })).toEqual({ handleCode: "ABCD2345" });
    expect(requestFriendSchema.safeParse({ handleCode: "ABCD" }).success).toBe(false);
    expect(requestFriendSchema.safeParse({ handleCode: "ABCD234O" }).success).toBe(false);
    expect(requestFriendSchema.safeParse({ query: "Туяа" }).success).toBe(false);
  });

  it("requests by code or by shared-group user, counting the limit", async () => {
    expect(await svc.requestFriend({ handleCode: "ABCD2345" })).toEqual({ ok: true, data: { id: "fr1" } });
    expect(f.argsOf("rpc:teen_request_friend", "args")[0]).toEqual([{ p_handle_code: "ABCD2345" }]);
    await svc.requestFriend({ userId: B });
    expect(f.argsOf("rpc:teen_request_friend", "args")[1]).toEqual([{ p_user: B }]);
    expect(f.argsOf("rpc:check_rate_limit", "args")[0]).toEqual([{ scope: "teen_friend_request", subject: "self", window_sec: 3600, max: 20 }]);
  });

  it("maps refusals: main caller, not approved, unknown code, rate limit", async () => {
    for (const [message, expected] of [["not_allowed", "FORBIDDEN"], ["not_approved", "FORBIDDEN"], ["not_found", "NOT_FOUND"], ["exists", "CONFLICT"]] as const) {
      f.on("rpc:teen_request_friend", { error: { message } });
      expect(code(await svc.requestFriend({ handleCode: "ABCD2345" }))).toBe(expected);
    }
    f.on("rpc:check_rate_limit", { data: { allowed: false, remaining: 0, retry_after_sec: 60 } });
    expect(code(await svc.requestFriend({ handleCode: "ABCD2345" }))).toBe("RATE_LIMITED");
  });

  it("parent removal passes the teen id", async () => {
    await svc.removeFriend(B, C);
    expect(f.argsOf("rpc:teen_remove_friend", "args")[0]).toEqual([{ p_other: B, p_teen: C }]);
    await svc.respondFriend("fr1", true);
    expect(f.argsOf("rpc:teen_respond_friend", "args")[0]).toEqual([{ p_id: "fr1", p_accept: true }]);
  });

  it("lists friends and requests with display names", async () => {
    f.on("teen_friendships", { data: [
      { id: "a", user_lo: UID, user_hi: B, requested_by: UID, status: "accepted" },
      { id: "b", user_lo: UID, user_hi: C, requested_by: C, status: "pending" },
    ] }).on("teen_profiles", { data: [{ user_id: B, display_name: "Бат" }, { user_id: C, display_name: "Цэцэг" }] });
    expect(await svc.myFriends()).toEqual({ ok: true, data: {
      friends: [{ userId: B, displayName: "Бат" }],
      requests: [{ id: "b", userId: C, displayName: "Цэцэг", incoming: true }],
    } });
    expect(readFileSync("src/server/services/teen-friends.service.ts", "utf8")).not.toMatch(/service-client|getServiceClient/);
  });
});
