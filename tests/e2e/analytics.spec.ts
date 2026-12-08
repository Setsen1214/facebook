import { expect, test, type Page } from "@playwright/test";
import { consentLabels } from "@/lib/i18n/copy/consents";

// T-M6-14 (AC-M6-12): Vercel Analytics loads on public and app pages, never on /admin,
// and the cross-border consent names it.
async function analyticsRequests(page: Page, path: string): Promise<number> {
  let n = 0;
  await page.route("**/_vercel/insights/script.js", (route) => {
    n += 1;
    return route.fulfill({ status: 200, contentType: "application/javascript", body: "" });
  });
  await page.goto(path);
  await page.waitForLoadState("load");
  await page.waitForTimeout(500);
  return n;
}

test("analytics loads on public pages", async ({ page }) => {
  expect(await analyticsRequests(page, "/")).toBe(1);
  expect(await page.locator('script[src="/_vercel/insights/script.js"]').getAttribute("nonce")).toBeDefined();
});

test("no analytics code on /admin", async ({ page }) => {
  expect(await analyticsRequests(page, "/admin/login")).toBe(0);
  expect(await page.locator('script[src*="_vercel/insights"]').count()).toBe(0);
});

test("the cross-border consent lists Vercel Analytics", () => {
  expect(consentLabels.cross_border).toContain("Vercel Analytics");
});
