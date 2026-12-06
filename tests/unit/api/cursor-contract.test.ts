import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const run = vi.fn();
vi.mock("@/server/services/feed.service", () => ({ getFeedPage: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/comments.service", () => ({ listComments: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/search.service", () => ({ search: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/messages.service", () => ({ listMessages: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/notifications.service", () => ({ listNotifications: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/directory.service", () => ({ listDirectory: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/user-posts.service", () => ({ listUserPosts: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/admin-reports.service", () => ({ listReportQueue: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/admin-users.service", () => ({ searchUsers: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/admin-verification.service", () => ({ listQueue: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/admin-scam.service", () => ({ listScamQueue: (...a: unknown[]) => run(...a), listScamResponses: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/admin-outlets.service", () => ({ listOutletQueue: (...a: unknown[]) => run(...a), listApprovedOutlets: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/admin-teen.service", () => ({ listTeenQueue: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/articles-query.service", () => ({ listNews: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/teen-posts.service", () => ({ listTeenFeed: (...a: unknown[]) => run(...a) }));
vi.mock("@/server/services/conversation-access.service", () => ({ conversationAccess: async () => ({ ok: true, data: {} }) }));

const ID = "55555555-5555-4555-8555-555555555555";
const ROUTES: Record<string, string> = {
  feed: "",
  comments: `postId=${ID}`,
  search: "q=бат&type=people",
  messages: `conversationId=${ID}`,
  notifications: "",
  directory: "",
  posts: `authorId=${ID}`,
  "admin/reports": "",
  "admin/users": "q=бат",
  "admin/verification": "",
  "admin/scam": "",
  "admin/scam/responses": "",
  "admin/outlets": "",
  "admin/outlets/approved": "",
  "admin/teen": "",
  news: "scope=all",
  "teen/feed": "",
};
const read = (path: string) => readFileSync(path, "utf8");
const LIST_SERVICES = ["feed", "comments", "search", "messages", "notifications", "directory", "reports", "user-posts", "admin-reports", "admin-users", "articles-query", "teen-posts",
  "admin-verification", "admin-scam", "admin-outlets", "admin-teen"];

// AC-M2-32, AC-M2-11: every cursor list route shares one helper (listRoute ->
// paginationFrom -> lib/cursor) and every list service builds pages with lib/cursor toPage.
describe("cursor contract", () => {
  beforeEach(() => run.mockReset().mockResolvedValue({ ok: true, data: { items: [], nextCursor: null } }));

  it("every list route uses the shared listRoute helper", () => {
    for (const name of Object.keys(ROUTES)) expect(read(`src/app/api/${name}/route.ts`)).toMatch(/from "@\/server\/list-route"/);
    expect(read("src/server/list-route.ts")).toMatch(/paginationFrom/);
    expect(read("src/server/validators/pagination.schema.ts")).toMatch(/from "@\/lib\/cursor"/);
  });

  it("the admin audit log pages with lib/cursor too (no own cursor format)", () => {
    const source = read("src/server/services/audit.service.ts");
    expect(source).toMatch(/from "@\/lib\/cursor"/);
    expect(source).toMatch(/toPage\(/);
  });

  it("every list service pages with lib/cursor toPage", () => {
    for (const name of LIST_SERVICES) {
      const source = read(`src/server/services/${name}.service.ts`);
      expect(source, name).toMatch(/import \{ toPage, type Cursor \} from "@\/lib\/cursor"/);
      expect(source, name).toMatch(/toPage\(/);
    }
  });

  it("no other file encodes cursors itself", () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name)) files.push(p);
      }
    };
    walk("src");
    const own = (p: string) => p.endsWith(join("lib", "cursor.ts"));
    const offenders = files.filter((p) => !own(p) && /btoa\(|base64url/.test(read(p)));
    expect(offenders).toEqual([]);
  });

  it.each(Object.entries(ROUTES))("GET /api/%s: default 15, clamps to 10-20, rejects a bad cursor", async (name, query) => {
    const route = await import(`@/app/api/${name}/route`);
    const url = (extra: string) => new Request(`http://localhost/api/${name}?${[query, extra].filter(Boolean).join("&")}`);
    const res = await route.GET(url(""));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, data: { items: [], nextCursor: null } });
    expect(run.mock.lastCall?.at(-1)).toMatchObject({ cursor: null, limit: 15 });
    await route.GET(url("limit=3"));
    expect(run.mock.lastCall?.at(-1)).toMatchObject({ limit: 10 });
    await route.GET(url("limit=99"));
    expect(run.mock.lastCall?.at(-1)).toMatchObject({ limit: 20 });
    const calls = run.mock.calls.length;
    expect((await route.GET(url("cursor=%7Bbad"))).status).toBe(400);
    expect(run.mock.calls.length).toBe(calls);
  });
});
