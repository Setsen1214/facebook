import { expect, test, type Page } from "@playwright/test";
import { feedCopy } from "@/lib/i18n/copy/feed";
import { listsCopy } from "@/lib/i18n/copy/lists";
import { axeViolations, mainUser, seedPosts, signIn } from "./helpers/social";

// AC-M2-11, AC-M2-12: 15 per page, skeleton first, next page on scroll without
// duplicates, "all caught up" at the end, touch pull-to-refresh (and the button fallback).

test.use({ hasTouch: true });

const cards = (page: Page) => page.getByTestId("post-card");
const bodies = (n: number, tag: string) => Array.from({ length: n }, (_, i) => `${tag} #${String(i).padStart(2, "0")}`);

async function scrollToEnd(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
}

async function pull(page: Page, distance = 220) {
  const box = await page.getByTestId("pull-to-refresh").boundingBox();
  const top = Math.round((box?.y ?? 300) + 10);
  const cdp = await page.context().newCDPSession(page);
  const x = Math.round((box?.x ?? 0) + 40);
  const at = (y: number) => [{ x, y }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(top) });
  for (let y = top + 20; y <= top + distance; y += 20) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(y) });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test("feed pages by 15, loads more on scroll, refreshes by pull", async ({ page }) => {
  const user = await mainUser("feed");
  const tag = `fs${user.id.slice(0, 6)}`;
  await seedPosts(user.id, bodies(50, tag));
  await page.route("**/api/feed*", async (route) => {
    await new Promise((r) => setTimeout(r, 600));
    await route.continue();
  });
  await signIn(page, user);
  await page.goto("/feed");
  // The route loading.tsx and the list may both show a skeleton for a moment.
  await expect(page.getByTestId("feed-skeleton").first()).toBeVisible();
  await expect(cards(page)).toHaveCount(15);
  await expect(cards(page).first()).toContainText(`${tag} #49`);
  expect(await axeViolations(page)).toEqual([]);

  await scrollToEnd(page);
  await expect(cards(page)).toHaveCount(30);
  await scrollToEnd(page);
  await expect(cards(page)).toHaveCount(45);
  const texts = await page.getByTestId("post-card").locator("p.whitespace-pre-wrap").allInnerTexts();
  const own = texts.filter((t) => t.startsWith(tag));
  expect(new Set(own).size).toBe(own.length);
  expect(own.slice(0, 45)).toEqual(bodies(50, tag).reverse().slice(0, 45));

  await page.evaluate(() => window.scrollTo(0, 0));
  await seedPosts(user.id, [`${tag} fresh`], Date.now());
  await pull(page);
  await expect(cards(page).first()).toContainText(`${tag} fresh`);
  await expect(cards(page)).toHaveCount(15);

  await seedPosts(user.id, [`${tag} button`], Date.now() + 1000);
  await page.getByRole("button", { name: listsCopy.refresh }).click();
  await expect(cards(page).first()).toContainText(`${tag} button`);
});

test("a profile's posts end with 'all caught up'", async ({ page }) => {
  const user = await mainUser("ends");
  const tag = `pe${user.id.slice(0, 6)}`;
  await seedPosts(user.id, bodies(32, tag));
  await signIn(page, user);
  await page.goto(`/u/${user.handle}`);
  await expect(cards(page)).toHaveCount(15);
  for (const n of [30, 32]) {
    await scrollToEnd(page);
    await expect(cards(page)).toHaveCount(n);
  }
  await scrollToEnd(page);
  await expect(page.getByText(listsCopy.allCaughtUp)).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
});

test("an empty profile shows the empty state", async ({ page }) => {
  const user = await mainUser("empty");
  await signIn(page, user);
  await page.goto(`/u/${user.handle}`);
  await expect(page.getByText(feedCopy.empty).or(page.getByText("Нийтлэл алга."))).toBeVisible();
});
