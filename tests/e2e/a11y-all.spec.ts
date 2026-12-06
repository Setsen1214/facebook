import { expect, test, type Page } from "@playwright/test";
import { seedListing } from "./helpers/market";
import { seedArticle, seedOutlet } from "./helpers/news";
import { axeViolations, mainUser, signIn } from "./helpers/social";
import { approvedTeen, signInTeen, teenFlagOn } from "./helpers/teen";
import { moderator } from "./helpers/teen-staff";

// T-M6-28 (AC-X-05): axe WCAG 2.1 AA on every screen, at 360 px (mobile-360) and 1280 px
// (desktop-1280). Each test visits one area and reports every violation with its path.
test.describe.configure({ timeout: 180_000 });

const PUBLIC = ["/", "/login", "/register", "/forgot-password", "/stats", "/scam-check", "/offline", "/no-such-page"];
const MAIN = ["/feed", "/search?q=a", "/directory", "/market", "/market/new", "/market/mine", "/deals", "/news", "/news/outlets",
  "/news/apply", "/notifications", "/messages", "/settings", "/settings/privacy", "/settings/security", "/settings/deletion",
  "/invites", "/b/new", "/scam-report/new", "/verify"];
const TEEN = ["/teen", "/teen/friends", "/teen/groups", "/teen/groups/new", "/teen/messages", "/teen/profile"];
const ADMIN = ["/admin", "/admin/verification", "/admin/reports", "/admin/scam", "/admin/users", "/admin/sources",
  "/admin/categories", "/admin/outlets", "/admin/teen", "/admin/audit"];

async function audit(page: Page, paths: string[]): Promise<string[]> {
  const out: string[] = [];
  for (const path of paths) {
    await page.goto(path);
    await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => undefined); // /stats polls
    out.push(...(await axeViolations(page)).map((v) => `${path} ${v}`));
  }
  return out;
}

test("public screens", async ({ page }) => {
  expect(await audit(page, PUBLIC)).toEqual([]);
});

test("Main screens, including a profile, listing, outlet and article", async ({ page }) => {
  const user = await mainUser("a11y");
  const listing = await seedListing(user.id, { title: "Хүртээмжийн зар" });
  const outlet = await seedOutlet(user.id, "Хүртээмжийн хэвлэл");
  const article = await seedArticle(outlet.id, user.id, "Хүртээмжийн шалгалтын мэдээ");
  await signIn(page, user);
  const dynamic = [`/u/${user.handle}`, `/market/${listing}`, `/news/o/${outlet.slug}`, `/news/a/${article}`];
  expect(await audit(page, [...MAIN, ...dynamic])).toEqual([]);
});

test("teen and parent screens", async ({ page, browser }) => {
  await teenFlagOn();
  const { teen, parent } = await approvedTeen("a11yt");
  await signInTeen(page, teen);
  expect(await audit(page, TEEN)).toEqual([]);
  const ctx = await browser.newContext();
  const pp = await ctx.newPage();
  await signIn(pp, parent);
  expect(await audit(pp, ["/parent"])).toEqual([]);
  await ctx.close();
});

test("admin screens", async ({ page }) => {
  await moderator(page);
  expect(await audit(page, ADMIN)).toEqual([]);
});
