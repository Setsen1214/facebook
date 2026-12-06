import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clampLimit, LIMIT_DEFAULT, LIMIT_MAX, LIMIT_MIN } from "@/lib/cursor";

// T-M6-15 (AC-M6-13): every feed and search (main feed, search tabs, directory, market,
// news, teen feed, notifications, messages, admin queues) is one cursor route through the
// shared listRoute helper with 10-20 items per page, and its screen uses the shared hook.
const read = (p: string) => readFileSync(p, "utf8");
const LISTS: [route: string, component: string][] = [
  ["feed", "feed/FeedList"],
  ["search", "feed/SearchResults"],
  ["directory", "directory/DirectoryResults"],
  ["listings", "market/ListingResults"],
  ["news", "news/NewsList"],
  ["teen/feed", "teen/TeenFeed"],
  ["notifications", "notifications/NotificationList"],
  ["messages", "dm/ChatView"],
  ["admin/reports", "admin/ReportQueue"],
  ["admin/users", "admin/UserSearch"],
  ["admin/verification", "admin/VerificationQueue"],
  ["admin/scam", "admin/ScamQueue"],
  ["admin/scam/responses", "admin/ScamQueue"],
  ["admin/outlets", "admin/OutletQueue"],
  ["admin/outlets/approved", "admin/OutletQueue"],
  ["admin/teen", "admin/TeenQueue"],
];

describe("all list endpoints", () => {
  it("page size is clamped to 10-20 (default 15)", () => {
    expect([LIMIT_MIN, LIMIT_DEFAULT, LIMIT_MAX]).toEqual([10, 15, 20]);
    for (const [input, out] of [[undefined, 15], [1, 10], [5, 10], [12, 12], [20, 20], [500, 20], ["abc", 15], [15.7, 15]] as const) {
      expect(clampLimit(input), String(input)).toBe(out);
    }
  });

  it.each(LISTS)("/api/%s uses listRoute; its screen uses the shared list hook", (route, component) => {
    expect(read(`src/app/api/${route}/route.ts`)).toMatch(/from "@\/server\/list-route"/);
    const src = read(`src/components/features/${component}.tsx`);
    expect(src).toMatch(/use(InfiniteList|ApiList|Feed|Messages)\(|<InfiniteList/);
  });

  it("search covers every tab through the same route", () => {
    const schema = read("src/server/validators/search.schema.ts");
    for (const tab of ["people", "posts"]) expect(schema).toContain(`"${tab}"`);
  });
});
