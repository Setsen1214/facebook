import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { adminCopy } from "@/lib/i18n/copy/admin";
import { categoriesCopy as cc } from "@/lib/i18n/copy/admin-content";
import { admin } from "../rls/harness/admin";
import { audited } from "./helpers/admin";
import { axeViolations, mainUser, signIn } from "./helpers/social";
import { reviewer } from "./helpers/verification";

// T-M2-69 part 2 (AC-M2-30, AC-M2-31, AC-M1-42): category deactivation (audited) and the
// moderator's limits; the dashboard passes axe.

test("an admin adds and deactivates a category; new businesses cannot pick it", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const slug = `e2e-${randomUUID().slice(0, 8)}`;
  const name = `Ангилал ${slug}`;
  const adm = await reviewer(browser, "admin");
  try {
    await adm.page.goto("/admin/categories");
    const add = adm.page.getByTestId("category-new");
    await add.getByLabel(cc.slug).fill(slug);
    await add.getByLabel(cc.nameMn).fill(name);
    await add.getByRole("button", { name: cc.add }).click();
    const row = adm.page.getByTestId(`category-${slug}`);
    await expect(row).toBeVisible();
    await row.getByLabel(cc.active).uncheck();
    await row.getByRole("button", { name: cc.save }).click();
    await expect(adm.page.getByTestId(`category-${slug}`)).toContainText(cc.inactive);
    const id = (await admin().from("categories").select("id, active").eq("slug", slug).single()).data!;
    expect(id.active).toBe(false);
    expect(await audited("update_category", id.id)).toBe(1);

    const owner = await mainUser("aoc");
    await signIn(page, owner);
    await page.goto("/b/new");
    await expect(page.locator("select[name=categoryId]")).toBeVisible();
    await expect(page.locator("select[name=categoryId] option", { hasText: name })).toHaveCount(0);
  } finally {
    await adm.close();
    await admin().from("categories").delete().eq("slug", slug);
  }
});

test("a moderator handles reports but cannot manage users or categories", async ({ browser }) => {
  const mod = await reviewer(browser, "moderator");
  await expect(mod.page.getByTestId("metric-users")).toBeVisible();
  expect(await axeViolations(mod.page)).toEqual([]);
  const nav = mod.page.getByRole("navigation", { name: adminCopy.navLabel });
  await expect(nav.getByRole("link", { name: adminCopy.nav.reports })).toBeVisible();
  await expect(nav.getByRole("link", { name: adminCopy.nav.users })).toHaveCount(0);
  for (const path of ["/admin/users", "/admin/categories", `/admin/users/${randomUUID()}`]) {
    await mod.page.goto(path);
    await expect(mod.page.getByRole("heading", { name: adminCopy.forbiddenTitle })).toBeVisible();
  }
  const res = await mod.page.request.get("/api/admin/users?q=test");
  expect(res.status()).toBe(403);
  await mod.close();
});
