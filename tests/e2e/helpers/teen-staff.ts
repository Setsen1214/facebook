// M5 E2E staff steps: a moderator (TOTP enrolled) approves pending teen content on /admin/teen.
import { expect, type Page } from "@playwright/test";
import { teenAdminCopy } from "@/lib/i18n/copy/teen-admin";
import { adminEnroll } from "./admin";
import { createUser } from "./users";

export async function moderator(page: Page) {
  const mod = await createUser("teenmod", { role: "moderator" });
  await adminEnroll(page, mod.email);
}

export async function moderatorApproves(page: Page, text: string) {
  await page.goto("/admin/teen");
  const item = page.getByRole("article").filter({ hasText: text });
  await item.getByLabel(teenAdminCopy.reason).fill("Дүрэмд нийцсэн");
  await item.getByRole("button", { name: teenAdminCopy.approve }).click();
  await expect(page.getByRole("article").filter({ hasText: text })).toHaveCount(0);
}
