import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { sourcesCopy } from "@/lib/i18n/copy/growth";
import { admin } from "../rls/harness/admin";
import { adminEnroll } from "./helpers/admin";
import { field, loginAs } from "./helpers/forms";
import { createUser, fakeIp } from "./helpers/users";

// AC-M1-27, AC-M1-42: admin creates a source and downloads its QR; others get 403.

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
});

test("an admin creates a source, sees it listed and downloads a 512 px QR", async ({ page }) => {
  const boss = await createUser("src", { role: "admin" });
  await adminEnroll(page, boss.email);
  await page.goto("/admin/sources");
  const slug = `e2e-${randomUUID().slice(0, 8)}`;
  await field(page, sourcesCopy.labelLabel).fill("Их сургууль");
  await field(page, sourcesCopy.slugLabel).fill(slug);
  await page.getByRole("button", { name: sourcesCopy.create }).click();
  await expect(page.getByText(sourcesCopy.created)).toBeVisible();
  await expect(page.getByRole("cell", { name: slug })).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  await field(page, sourcesCopy.slugLabel).fill(slug);
  await field(page, sourcesCopy.labelLabel).fill("Давхар");
  await page.getByRole("button", { name: sourcesCopy.create }).click();
  await expect(page.getByText(sourcesCopy.slugTaken)).toBeVisible();

  const { data } = await admin().from("sources").select("id").eq("slug", slug).single();
  const res = await page.request.get(`/api/admin/sources/${data!.id}/qr`);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
  expect((await res.body()).readUInt32BE(16)).toBe(512);
  const audit = (await admin().from("admin_audit_log").select("actor_id").eq("action", "source_create").eq("target_id", data!.id)).data;
  expect(audit).toEqual([{ actor_id: boss.id }]);
});

test("a signed-in user gets 403 from the QR API", async ({ page }) => {
  const user = await createUser("srcuser");
  await loginAs(page, user.email);
  await expect(page).toHaveURL(/\/feed$/);
  expect((await page.request.get(`/api/admin/sources/${randomUUID()}/qr`)).status()).toBe(403);
});
