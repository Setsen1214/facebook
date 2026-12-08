import { expect, test } from "@playwright/test";
import { t } from "@/lib/i18n/format";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { trustCopy } from "@/lib/i18n/copy/trust";
import { seedListing } from "./helpers/market";
import { axeViolations, mainUser, secondBrowser, signIn } from "./helpers/social";

// T-M3-26 (AC-M3-04..07): trust explanation on the listing, contact seller opens a DM,
// the seller finds the deal under /deals, both confirm, one review each, no second form.

test("contact opens a DM; both parties confirm the deal and leave one review each", async ({ page, browser }) => {
  const [seller, buyer] = await Promise.all([mainUser("mds"), mainUser("mdb")]);
  const title = `Хэлцэл ${seller.id.slice(0, 6)}`;
  const id = await seedListing(seller.id, { title, price: 30000 });
  await signIn(page, buyer);
  await page.goto(`/market/${id}`);
  await page.getByRole("button", { name: trustCopy.explain }).click();
  await expect(page.getByRole("dialog", { name: trustCopy.explain })).toContainText(trustCopy.formula);
  await page.getByRole("button", { name: trustCopy.close }).click();
  await page.getByRole("button", { name: m.contactSeller }).click();
  await expect(page).toHaveURL(/\/messages\/[0-9a-f-]{36}$/, { timeout: 15_000 });

  await page.goto(`/market/${id}`);
  await page.getByRole("button", { name: m.startDeal }).click();
  await expect(page).toHaveURL(/\/deals\/[0-9a-f-]{36}$/, { timeout: 15_000 });
  const dealUrl = new URL(page.url()).pathname;
  await page.getByRole("button", { name: m.deal.confirm }).click();
  await expect(page.getByText(m.deal.confirmed)).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);

  const other = await secondBrowser(browser, seller);
  await other.page.goto("/market/mine");
  await other.page.getByRole("link", { name: m.dealsLink }).click();
  await other.page.locator(`a[href="${dealUrl}"]`).click();
  await other.page.getByRole("button", { name: m.deal.confirm }).click();
  await expect(other.page.getByText(m.deal.completed)).toBeVisible();
  await other.page.getByRole("radio", { name: t(m.review.starLabel, { n: 5 }) }).check({ force: true });
  await other.page.getByLabel(m.review.body).fill("Найдвартай худалдан авагч");
  await other.page.getByRole("button", { name: m.review.submit }).click();
  await expect(other.page.getByText(m.review.done)).toBeVisible();
  await expect(other.page.getByRole("button", { name: m.review.submit })).toHaveCount(0);
  await other.close();

  await page.reload();
  await expect(page.getByText(m.deal.completed)).toBeVisible();
  await page.getByRole("radio", { name: t(m.review.starLabel, { n: 4 }) }).check({ force: true });
  await page.getByRole("button", { name: m.review.submit }).click();
  await expect(page.getByText(m.review.done)).toBeVisible();
  await expect(page.getByText(t(m.review.starLabel, { n: 5 }))).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
});
