import { expect, test } from "@playwright/test";
import { t } from "@/lib/i18n/format";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { listingCategory, seedListing } from "./helpers/market";
import { axeViolations, mainUser, signIn } from "./helpers/social";
import { photo } from "./helpers/verification";

// T-M3-26 (AC-M3-01..03): unverified locked state, create a listing with photos, filters
// combined with AND. The deal flow is in market-deal.spec.ts (100-line rule).

test("unverified users see the sell and contact actions locked", async ({ page }) => {
  const [user, seller] = await Promise.all([mainUser("mku", false), mainUser("mks")]);
  const id = await seedListing(seller.id, { title: `Түгжээ ${seller.id.slice(0, 6)}` });
  await signIn(page, user);
  await page.goto("/market");
  await expect(page.getByRole("button", { name: m.newListing })).toBeDisabled();
  await expect(page.getByText(m.lockedBody)).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
  await page.goto("/market/new");
  await expect(page.getByRole("heading", { name: m.lockedTitle })).toBeVisible();
  await page.goto(`/market/${id}`);
  await expect(page.getByRole("button", { name: m.contactSeller })).toBeDisabled();
  await expect(page.getByText(m.contactUnverified)).toBeVisible();
});

test("a verified seller creates a listing with two photos and a tugrik price", async ({ page }) => {
  const seller = await mainUser("mkc");
  const title = `Дугуй ${seller.id.slice(0, 6)}`;
  await signIn(page, seller);
  await page.goto("/market/new");
  await page.getByLabel(m.fields.title).fill(title);
  await page.getByLabel(m.fields.price).fill("12 500");
  await expect(page.getByText(t(m.pricePreview, { price: "12,500₮" }))).toBeVisible();
  await page.getByLabel(m.fields.category).selectOption({ label: (await listingCategory()).nameMn });
  await page.getByLabel(m.fields.city).fill("Дархан");
  await page.getByLabel(m.fields.condition).selectOption({ label: m.conditions.like_new });
  await page.locator("input[type=file]").setInputFiles([await photo("listing-1"), await photo("listing-2")]);
  await expect(page.getByRole("img", { name: t(m.photoPreview, { n: 2 }) })).toBeVisible();
  await expect(page.getByText(m.uploading)).toHaveCount(0, { timeout: 15_000 });
  await page.getByRole("button", { name: t(m.moveLater, { n: 1 }) }).click();
  expect(await axeViolations(page)).toEqual([]);
  await page.getByRole("button", { name: m.newListing }).click();

  await expect(page).toHaveURL(/\/market\/[0-9a-f-]{36}$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("12,500₮")).toBeVisible();
  await expect(page.getByRole("img", { name: t(m.photo, { title, n: 2 }) })).toBeVisible();
  await expect(page.getByText(m.contactSelf)).toHaveCount(0);
  await expect(page.getByRole("button", { name: m.markSold })).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
});

test("market filters combine with AND and sort by price", async ({ page }) => {
  const [seller, buyer] = await Promise.all([mainUser("mkf"), mainUser("mkb")]);
  const tag = `ф${seller.id.slice(0, 6)}`;
  await seedListing(seller.id, { title: `${tag} хямд`, price: 5000, city: "Эрдэнэт", condition: "used" });
  await seedListing(seller.id, { title: `${tag} үнэтэй`, price: 90000, city: "Эрдэнэт", condition: "used" });
  await seedListing(seller.id, { title: `${tag} шинэ`, price: 20000, city: "Эрдэнэт", condition: "new" });
  await seedListing(seller.id, { title: `${tag} өөр хот`, price: 7000, city: "Дархан", condition: "used" });
  await signIn(page, buyer);
  await page.goto(`/market?q=${encodeURIComponent(tag)}`);
  const cards = page.getByRole("article").filter({ hasText: tag });
  await expect(cards).toHaveCount(4);
  expect(await axeViolations(page)).toEqual([]);

  await page.getByLabel(m.fields.city).fill("Эрдэнэт");
  await page.getByLabel(m.fields.condition).selectOption({ label: m.conditions.used });
  await page.getByLabel(m.filters.sort).selectOption({ label: m.sorts.price_asc });
  await page.getByRole("button", { name: m.filters.apply }).click();
  await expect(page).toHaveURL(/condition=used/);
  await expect(cards).toHaveCount(2);
  await expect(cards.first()).toContainText(`${tag} хямд`);
  await expect(cards.last()).toContainText(`${tag} үнэтэй`);

  await page.goto(`/market?q=${encodeURIComponent(tag)}&minPrice=6000&maxPrice=50000`);
  await expect(cards).toHaveCount(2);
  await expect(page.getByText(`${tag} хямд`)).toHaveCount(0);
});
