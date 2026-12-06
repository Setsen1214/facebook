import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const feed = vi.fn();
const messages = vi.fn();
const access = vi.fn();
vi.mock("@/server/services/teen-posts.service", () => ({ listTeenFeed: (...a: unknown[]) => feed(...a) }));
vi.mock("@/server/services/messages.service", () => ({ listMessages: (...a: unknown[]) => messages(...a) }));
vi.mock("@/server/services/conversation-access.service", () => ({ conversationAccess: (...a: unknown[]) => access(...a) }));
const teenFeed = await import("@/app/api/teen/feed/route");
const messagesRoute = await import("@/app/api/messages/route");

const G = "55555555-5555-4555-8555-555555555555";
const C = "77777777-7777-4777-8777-777777777777";
const empty = { ok: true, data: { items: [], nextCursor: null } };
const get = (path: string) => new Request(`http://localhost:3100/api/${path}`);

// T-M5-24 (AC-M5-15, AC-M5-21): teen feed route; parent on a teen conversation is FORBIDDEN.
describe("teen feed and message access", () => {
  beforeEach(() => {
    for (const fn of [feed, messages]) fn.mockReset().mockResolvedValue(empty);
    access.mockReset().mockResolvedValue({ ok: true, data: {} });
  });

  it("teen feed pages with the shared contract and passes the group filter", async () => {
    const res = await teenFeed.GET(get(`teen/feed?groupId=${G}`));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(feed).toHaveBeenLastCalledWith({ groupId: G, cursor: null, limit: 15 });
    expect((await teenFeed.GET(get("teen/feed?groupId=x"))).status).toBe(400);
  });

  it("teen feed answers 404 for Main accounts (service NOT_FOUND)", async () => {
    feed.mockResolvedValue({ ok: false, error: { code: "NOT_FOUND", message: "x" } });
    expect((await teenFeed.GET(get("teen/feed"))).status).toBe(404);
  });

  it("a non-participant (parent of the teen) gets 403 and no messages are read", async () => {
    access.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN", message: "x" } });
    const res = await messagesRoute.GET(get(`messages?conversationId=${C}`));
    expect(res.status).toBe(403);
    expect(messages).not.toHaveBeenCalled();
    expect(access).toHaveBeenCalledWith(C);
  });

  it("participants still read pages; the access check uses RLS, not the service role", async () => {
    expect((await messagesRoute.GET(get(`messages?conversationId=${C}`))).status).toBe(200);
    expect(messages).toHaveBeenCalledOnce();
    expect(readFileSync("src/server/services/conversation-access.service.ts", "utf8")).not.toMatch(/service-client/);
  });
});
