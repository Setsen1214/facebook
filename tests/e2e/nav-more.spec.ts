import { expect, test } from "@playwright/test";
import { ui } from "@/lib/i18n/copy/ui";
import { axeViolations, mainUser, signIn } from "./helpers/social";

// M4 follow-up: the mobile bar keeps 5 tabs; "More" is a disclosure with the other links.
// The desktop sidebar lists every link.

test("mobile bar has 5 tabs and More opens the remaining links", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile-360", "mobile only");
  await signIn(page, await mainUser("navm"));
  await page.goto("/feed");
  const bar = page.getByRole("navigation", { name: ui.mainNav });
  await expect(bar.getByRole("listitem")).toHaveCount(5);
  const more = bar.getByRole("button", { name: ui.nav.more });
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await more.click();
  await expect(more).toHaveAttribute("aria-expanded", "true");
  const menu = bar.getByRole("list", { name: ui.nav.moreMenu });
  for (const label of [ui.nav.search, ui.nav.directory, ui.nav.news, ui.nav.scamCheck, ui.nav.settings]) {
    await expect(menu.getByRole("link", { name: label })).toBeVisible();
  }
  expect(await axeViolations(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await expect(more).toBeFocused();
  await more.click();
  await menu.getByRole("link", { name: ui.nav.news }).click();
  await expect(page).toHaveURL(/\/news/);
  await expect(more).toHaveAttribute("aria-expanded", "false");
});

test("desktop sidebar lists every link", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-1280", "desktop only");
  await signIn(page, await mainUser("navd"));
  await page.goto("/feed");
  const side = page.getByRole("navigation", { name: ui.sideNav });
  for (const label of [ui.nav.home, ui.nav.market, ui.nav.messages, ui.nav.notifications, ui.nav.search, ui.nav.directory, ui.nav.news, ui.nav.scamCheck, ui.nav.settings]) {
    await expect(side.getByRole("link", { name: label, exact: true })).toBeVisible();
  }
  expect(await axeViolations(page)).toEqual([]);
});
