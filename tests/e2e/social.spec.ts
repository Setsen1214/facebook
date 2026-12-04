import { expect, test, type Page } from "@playwright/test";
import { t } from "@/lib/i18n/format";
import { notificationsCopy } from "@/lib/i18n/mn/dm";
import { profileCopy } from "@/lib/i18n/mn/profile";
import { axeViolations, mainUser, secondBrowser, seedPosts, signIn } from "./helpers/social";

// AC-M2-14..17: follow, realtime notification and unread count in another browser,
// mark all read; mute hides posts silently; block hides both ways; privacy lists.

const menuAction = async (page: Page, name: string) => {
  await page.getByRole("button", { name: profileCopy.menu }).click();
  await page.getByRole("menuitem", { name, exact: true }).click();
};

test("a follow shows up live as a notification with an unread count", async ({ page, browser }) => {
  const [a, b] = await Promise.all([mainUser("nfa"), mainUser("nfb")]);
  await signIn(page, a);
  await page.goto("/notifications");
  await expect(page.getByRole("heading", { name: notificationsCopy.title })).toBeVisible();
  await page.waitForTimeout(1500);

  const other = await secondBrowser(browser, b);
  await other.page.goto(`/u/${a.handle}`);
  await other.page.getByRole("button", { name: profileCopy.follow, exact: true }).click();
  await expect(other.page.getByRole("button", { name: profileCopy.unfollow })).toHaveAttribute("aria-pressed", "true");

  const item = page.getByTestId("notification").filter({ hasText: notificationsCopy.types.follow });
  await expect(item).toBeVisible({ timeout: 3000 });
  await expect(page.getByRole("link", { name: t(notificationsCopy.bellLabel, { n: 1 }) })).toBeVisible({ timeout: 3000 });
  expect(await axeViolations(page)).toEqual([]);

  await page.getByRole("button", { name: notificationsCopy.markAllRead }).click();
  await expect(page.getByRole("link", { name: t(notificationsCopy.bellLabel, { n: 0 }) })).toBeVisible();
  await expect(item.getByText(notificationsCopy.unread)).toHaveCount(0);
  await other.close();
});

test("mute hides posts silently; block hides both ways; privacy lists undo them", async ({ page, browser }) => {
  const [a, b, c] = await Promise.all([mainUser("sma"), mainUser("smb"), mainUser("smc")]);
  const bText = `blocked-post ${b.id.slice(0, 6)}`;
  const cText = `muted-post ${c.id.slice(0, 6)}`;
  await seedPosts(b.id, [bText], Date.now());
  await seedPosts(c.id, [cText], Date.now());
  await signIn(page, a);
  await expect(page.getByText(cText)).toBeVisible();

  await page.goto(`/u/${c.handle}`);
  await menuAction(page, profileCopy.mute);
  await page.goto(`/u/${b.handle}`);
  await menuAction(page, profileCopy.block);
  await expect(page.getByText(profileCopy.blockedNotice)).toBeVisible();

  await page.goto("/feed");
  await expect(page.getByTestId("post-card").first()).toBeVisible();
  await expect(page.getByText(cText)).toHaveCount(0);
  await expect(page.getByText(bText)).toHaveCount(0);
  expect((await page.goto(`/u/${b.handle}`))?.status()).toBe(404);

  const other = await secondBrowser(browser, b);
  expect((await other.page.goto(`/u/${a.handle}`))?.status()).toBe(404);
  await other.close();
  const muted = await secondBrowser(browser, c);
  expect((await muted.page.goto(`/u/${a.handle}`))?.status()).toBe(200);
  await muted.close();

  await page.goto("/settings/privacy");
  const blockedList = page.getByRole("list", { name: profileCopy.blockedList });
  await expect(blockedList).toContainText(`@${b.handle}`);
  await expect(page.getByRole("list", { name: profileCopy.mutedList })).toContainText(`@${c.handle}`);
  expect(await axeViolations(page)).toEqual([]);
  await blockedList.getByRole("button", { name: new RegExp(profileCopy.unblock) }).click();
  await expect(page.getByText(profileCopy.emptyBlocked)).toBeVisible();
  expect((await page.goto(`/u/${b.handle}`))?.status()).toBe(200);
});
