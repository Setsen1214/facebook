import { expect, test, type Page } from "@playwright/test";
import { listsCopy } from "@/lib/i18n/copy/lists";
import { admin } from "../rls/harness/admin";
import { seedListing } from "./helpers/market";
import { seedArticle, seedOutlet } from "./helpers/news";
import { mainUser, seedPosts, signIn, type E2eUser } from "./helpers/social";

// T-M6-16 (AC-M6-14): each infinite list screen shows a skeleton first, loads the next page
// on scroll, ends with "all caught up", and has touch pull-to-refresh (button fallback).
// Feed, profile posts, DMs and the teen feed are covered by feed-scroll, dm-scroll and
// teen-social; admin queues by admin-ops.
test.use({ hasTouch: true });
const N = 22; // more than one page (15)

async function checkList(page: Page, path: string, api: string, item: string) {
  let calls = 0;
  await page.route(`**/api/${api}*`, async (route) => {
    calls += 1;
    await new Promise((r) => setTimeout(r, 500));
    await route.continue();
  });
  await page.goto(path);
  await expect(page.locator('[role="status"][aria-busy="true"]').first()).toBeVisible();
  await expect(page.getByText(item).first()).toBeVisible();
  for (let i = 0; i < 4 && !(await page.getByText(listsCopy.allCaughtUp).isVisible()); i++) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(800);
  }
  await expect(page.getByText(listsCopy.allCaughtUp)).toBeVisible();
  expect(await page.getByText(item).count()).toBeGreaterThanOrEqual(N);
  await expect(page.getByTestId("pull-to-refresh")).toHaveCount(1);
  const before = calls;
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: listsCopy.refresh }).click();
  await expect.poll(() => calls).toBeGreaterThan(before);
}

let user: E2eUser;
test.beforeEach(async () => {
  user = await mainUser("lists");
});

test("search results", async ({ page }) => {
  const tag = `ls${user.id.slice(0, 6)}`;
  await seedPosts(user.id, Array.from({ length: N }, (_, i) => `${tag} хайлт ${i}`));
  await signIn(page, user);
  await checkList(page, `/search?q=${tag}&type=posts`, "search", `${tag} хайлт`);
});

test("market listings", async ({ page }) => {
  const tag = `lm${user.id.slice(0, 6)}`;
  for (let i = 0; i < N; i++) await seedListing(user.id, { title: `${tag} бараа ${i}` });
  await signIn(page, user);
  await checkList(page, `/market?q=${tag}`, "listings", `${tag} бараа`);
});

test("news of an outlet", async ({ page }) => {
  const tag = `ln${user.id.slice(0, 6)}`;
  const outlet = await seedOutlet(user.id, `Мэдээ ${tag}`);
  for (let i = 0; i < N; i++) await seedArticle(outlet.id, user.id, `${tag} мэдээ ${i}`, new Date(Date.now() - i * 60_000).toISOString());
  await signIn(page, user);
  await checkList(page, `/news/o/${outlet.slug}`, "news", `${tag} мэдээ`);
});

test("notifications", async ({ page }) => {
  const other = await mainUser("lists-actor");
  const name = `Найз ${user.id.slice(0, 6)}`;
  await admin().from("profiles").update({ display_name: name }).eq("id", other.id);
  const rows = Array.from({ length: N }, (_, i) => ({
    user_id: user.id, type: "follow", actor_id: other.id, created_at: new Date(Date.now() - i * 60_000).toISOString(),
  }));
  const { error } = await admin().from("notifications").insert(rows);
  if (error) throw new Error(error.message);
  await signIn(page, user);
  await checkList(page, "/notifications", "notifications", name);
});
