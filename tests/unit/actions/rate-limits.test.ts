import { beforeEach, describe, expect, it, vi } from "vitest";
import { LIMITS } from "@/server/services/rate-limit.service";
import { fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const posts = await import("@/server/actions/posts.actions");
const comments = await import("@/server/actions/posts-comments.actions");
const messages = await import("@/server/actions/messages.actions");
const reports = await import("@/server/actions/reports.actions");

const ID = "55555555-5555-4555-8555-555555555555";

// AC-M2-27: RATE_LIMITED after 20 posts/hour, 60 comments/hour, 30 messages/minute,
// 10 reports/hour. The action parses input, the service counts the event with the
// caller's own client (subject 'self'), and nothing is written once the limit is hit.
const cases = [
  { name: "post", scope: "post", table: "posts", window: 3600, max: 20, run: () => posts.createPost({ body: "сайн" }) },
  { name: "comment", scope: "comment", table: "comments", window: 3600, max: 60, run: () => comments.createComment({ postId: ID, body: "сайн" }) },
  { name: "message", scope: "message", table: "messages", window: 60, max: 30, run: () => messages.sendMessage({ conversationId: ID, body: "сайн" }) },
  { name: "report", scope: "report", table: "reports", window: 3600, max: 10, run: () => reports.createReport({ targetType: "post", targetId: ID, reason: "spam" }) },
] as const;

describe.each(cases)("rate limit: $name", ({ scope, table, window, max, run }) => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:is_verified", { data: true });
  });

  it(`uses the spec limit ${max} per ${window}s`, () => {
    expect(LIMITS[scope]).toEqual({ windowSec: window, max });
  });

  it("returns RATE_LIMITED with retryAfterSec and writes nothing", async () => {
    f.on("rpc:check_rate_limit", { data: { allowed: false, remaining: 0, retry_after_sec: 42 } });
    expect(await run()).toMatchObject({ ok: false, error: { code: "RATE_LIMITED", retryAfterSec: 42 } });
    expect(f.argsOf("rpc:check_rate_limit", "args")).toEqual([[{ scope, subject: "self", window_sec: window, max }]]);
    expect(f.argsOf(table, "insert")).toHaveLength(0);
  });

  it("counts against the limit and proceeds while allowed", async () => {
    f.on("rpc:check_rate_limit", { data: { allowed: true, remaining: max - 1, retry_after_sec: 0 } });
    f.on(table, { error: { code: "42501" } });
    expect(await run()).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect(f.argsOf(table, "insert")).toHaveLength(1);
  });

  it("invalid input never counts against the limit", async () => {
    const invalid = { posts: posts.createPost, comments: comments.createComment, messages: messages.sendMessage, reports: reports.createReport }[table];
    expect(await invalid({ body: "x".repeat(5000) })).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(f.callsTo("rpc:check_rate_limit")).toHaveLength(0);
  });
});
