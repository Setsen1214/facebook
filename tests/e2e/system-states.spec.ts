import { expect, test } from "@playwright/test";
import { common } from "../../src/lib/i18n/copy/common";
import { systemCopy as m } from "../../src/lib/i18n/copy/system";

// T-M6-08 (AC-M6-04): unknown route shows the Mongolian 404 with a link home; a thrown
// server error shows the Mongolian 500 without a stack; offline shows the banner, and a
// navigation without network gets the cached /offline page from the service worker.
test("unknown route: Mongolian 404 with a link home", async ({ page }) => {
  const res = await page.goto("/no-such-page-here");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: m.notFoundTitle })).toBeVisible();
  await page.getByRole("link", { name: m.home }).click();
  await expect(page).toHaveURL(/\/$|\/feed|\/login/);
});

test("server error: Mongolian 500 without stack or message", async ({ page }) => {
  await page.goto("/ui-kit/boom");
  await expect(page.getByRole("heading", { name: m.errorTitle })).toBeVisible();
  const html = await page.content();
  expect(html).not.toContain("secret-internal-detail");
  expect(html).not.toMatch(/at .*\.(js|ts):\d+/);
  await expect(page.getByRole("button", { name: m.retry })).toBeVisible();
});

test("offline: banner, then /offline for navigations", async ({ page, context }) => {
  await page.goto("/offline");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload(); // the page is now controlled by the worker
  await context.setOffline(true);
  await expect(page.getByText(common.offline)).toBeVisible();
  await page.goto("/stats").catch(() => undefined);
  await expect(page.getByRole("heading", { name: m.offlineTitle })).toBeVisible();
  await context.setOffline(false);
});
