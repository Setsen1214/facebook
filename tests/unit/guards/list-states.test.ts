import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// T-M6-08 (AC-M6-04): every list screen has a loading, an empty and an error state.
// InfiniteList brings a first-load skeleton, empty, error-with-retry and caught-up; a
// server-rendered list throws to the global error boundary and has its own empty state.
// Route loading.tsx only where no child route calls notFound(): a loading boundary streams
// the response, so a later notFound() would answer 200 instead of 404.
const LISTS: [route: string, component: string][] = [
  ["src/app/(main)/feed", "feed/FeedList"],
  ["src/app/(main)/search", "feed/SearchResults"],
  ["src/app/(main)/directory", "directory/DirectoryResults"],
  ["src/app/(main)/market", "market/ListingResults"],
  ["src/app/(main)/news", "news/NewsList"],
  ["src/app/(main)/notifications", "notifications/NotificationList"],
  ["src/app/(main)/messages", "dm/ConversationList"],
  ["src/app/(main)/u/[handle]", "profile/ProfileTabs"],
  ["src/app/teen/(space)", "teen/TeenFeed"],
  ["src/app/admin/reports", "admin/ReportQueue"],
  ["src/app/admin/users", "admin/UserSearch"],
  ["src/app/admin/verification", "admin/VerificationQueue"],
  ["src/app/admin/scam", "admin/ScamQueue"],
  ["src/app/admin/teen", "admin/TeenQueue"],
  ["src/app/admin/outlets", "admin/OutletQueue"],
];
const read = (p: string) => readFileSync(p, "utf8");
// Server-rendered lists whose child routes need a real 404 (no loading boundary allowed).
const NO_ROUTE_LOADING = ["src/app/(main)/messages", "src/app/admin/verification"];

describe("list screen states", () => {
  it("no loading boundary above a route that calls notFound()", () => {
    for (const [route] of LISTS) {
      if (!existsSync(`${route}/loading.tsx`)) continue;
      const pages = execSync(`grep -rl "notFound()" "${route}" || true`).toString().trim();
      expect(pages, route).toBe("");
    }
  });

  it("global 404, 500 and offline pages exist", () => {
    for (const f of ["src/app/not-found.tsx", "src/app/error.tsx", "src/app/global-error.tsx", "src/app/offline/page.tsx", "public/sw.js"]) {
      expect(existsSync(f), f).toBe(true);
    }
    expect(read("src/app/layout.tsx")).toContain("<OfflineBanner />");
  });

  it.each(LISTS)("%s has loading, empty and error states", (route, component) => {
    const src = read(`src/components/features/${component}.tsx`);
    const infinite = src.includes("<InfiniteList");
    expect(infinite || existsSync(`${route}/loading.tsx`) || NO_ROUTE_LOADING.includes(route), "loading state").toBe(true);
    expect(infinite || /EmptyState|empty/.test(src), "empty state").toBe(true);
    const client = src.trimStart().startsWith('"use client"');
    expect(infinite || !client || /role="alert"|error/i.test(src), "error state").toBe(true);
  });

  it("the 500 view never renders the error message or stack", () => {
    const src = read("src/components/layout/ErrorView.tsx");
    expect(src).not.toMatch(/\.message|\.stack/);
  });
});
