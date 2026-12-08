import { expect, test } from "@playwright/test";
import { t } from "@/lib/i18n/format";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { admin } from "../rls/harness/admin";
import { seedListing } from "./helpers/market";
import { axeViolations, mainUser, signIn } from "./helpers/social";
import { photo } from "./helpers/verification";

// M3 follow-up: /market/[id]/edit. The seller changes the title, removes a photo, adds one
// and reorders; the saved order is the shown order. Another user is sent back to the listing.

async function seedPhotos(sellerId: string, listingId: string, n: number): Promise<string[]> {
  const paths: string[] = [];
  for (let i = 0; i < n; i++) {
    const path = `listings/${sellerId}/${crypto.randomUUID()}.png`;
    const file = await photo(`seed-${i}`);
    const up = await admin().storage.from("media-public").upload(path, file.buffer, { contentType: "image/png" });
    if (up.error) throw new Error(`seed photo failed: ${up.error.message}`);
    paths.push(path);
  }
  const rows = paths.map((path, position) => ({ listing_id: listingId, path, position }));
  const { error } = await admin().from("listing_images").insert(rows);
  if (error) throw new Error(`seed listing images failed: ${error.message}`);
  return paths;
}

test("the seller edits fields and photos; other users cannot open the edit page", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const [seller, other] = await Promise.all([mainUser("mes"), mainUser("meo")]);
  const id = await seedListing(seller.id, { title: `Хуучин ${seller.id.slice(0, 6)}` });
  const [first, second] = await seedPhotos(seller.id, id, 2);

  await signIn(page, seller);
  await page.goto("/market/mine");
  await page.locator(`a[href="/market/${id}/edit"]`).click();
  await expect(page.getByRole("heading", { name: m.editListing })).toBeVisible();
  await expect(page.getByLabel(m.fields.title)).toHaveValue(`Хуучин ${seller.id.slice(0, 6)}`);
  expect(await axeViolations(page)).toEqual([]);

  const title = `Шинэ ${seller.id.slice(0, 6)}`;
  await page.getByLabel(m.fields.title).fill(title);
  await page.getByRole("button", { name: t(m.removePhoto, { n: 1 }) }).click();
  await page.locator("input[type=file]").setInputFiles([await photo("edit-added")]);
  await expect(page.getByRole("img", { name: t(m.photoPreview, { n: 2 }) })).toBeVisible();
  await expect(page.getByText(m.uploading)).toHaveCount(0, { timeout: 15_000 });
  await page.getByRole("button", { name: t(m.moveEarlier, { n: 2 }) }).click();
  await page.getByRole("button", { name: m.save }).click();

  await expect(page).toHaveURL(new RegExp(`/market/${id}$`), { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  const { data } = await admin().from("listing_images").select("path, position").eq("listing_id", id).order("position");
  expect(data?.map((r) => r.path)).toHaveLength(2);
  expect(data?.map((r) => r.path)).not.toContain(first);
  expect(data?.[1]?.path).toBe(second);
  expect(data?.[0]?.path).toMatch(new RegExp(`^listings/${seller.id}/`));
  await expect(page.locator(`a[href="/market/${id}/edit"]`)).toBeVisible();

  const ctx = await browser.newContext();
  const intruder = await ctx.newPage();
  await signIn(intruder, other);
  await intruder.goto(`/market/${id}/edit`);
  await expect(intruder).toHaveURL(new RegExp(`/market/${id}$`));
  await expect(intruder.getByRole("heading", { name: m.editListing })).toHaveCount(0);
  await expect(intruder.locator(`a[href="/market/${id}/edit"]`)).toHaveCount(0);
  await ctx.close();
});
