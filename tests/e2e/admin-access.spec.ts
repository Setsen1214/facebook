import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { adminCopy, auditCopy } from "@/lib/i18n/copy/admin";
import { errorMessages } from "@/lib/i18n/copy/errors";
import { admin } from "../rls/harness/admin";
import { adminChallenge, adminEnroll, adminPassword, finishEnroll } from "./helpers/admin";
import { loginAs } from "./helpers/forms";
import { createUser, fakeIp } from "./helpers/users";

// AC-M1-13, AC-M1-14, AC-M1-15, AC-M1-16, AC-M1-42.

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
});

test("anonymous /admin pages redirect to /admin/login; the API answers 401", async ({ page, request }) => {
  for (const path of ["/admin", "/admin/audit"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
  expect((await request.get("/api/admin/sources/x/qr")).status()).toBe(401);
});

test("a signed-in user gets 403 on /admin, even with role=admin in metadata (AC-M1-13)", async ({ page }) => {
  const user = await createUser("meta");
  await admin().auth.admin.updateUserById(user.id, { user_metadata: { role: "admin" }, app_metadata: { role: "admin" } });
  await loginAs(page, user.email);
  await expect(page).toHaveURL(/\/feed$/);
  const res = await page.goto("/admin");
  expect(res?.status()).toBe(403);
  await expect(page.getByRole("heading", { name: adminCopy.forbiddenTitle })).toBeVisible();
});

test("/admin/login refuses a non-staff account and leaves no session", async ({ page }) => {
  const user = await createUser("nonstaff");
  await adminPassword(page, user.email);
  await expect(page.getByText(errorMessages.FORBIDDEN)).toBeVisible();
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/login$/);
});

test("staff must enrol TOTP, then answer a challenge at AAL1; admin pages need AAL2", async ({ page, browser }) => {
  const boss = await createUser("boss", { role: "admin" });
  await loginAs(page, boss.email);
  // Signed in at AAL1 through /login: the admin gate goes straight to forced enrolment.
  await expect(page).toHaveURL(/\/admin\/login$/);
  const secret = await finishEnroll(page);
  await expect(page.getByRole("heading", { name: adminCopy.dashboardTitle })).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await page.goto("/admin/audit");
  await expect(page.getByRole("heading", { name: auditCopy.title })).toBeVisible();

  const other = await browser.newContext();
  const second = await other.newPage();
  await second.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
  await adminChallenge(second, boss.email, secret);
  await other.close();
});

test("moderators see queues but not admin-only pages (AC-M1-42)", async ({ page }) => {
  const mod = await createUser("mod", { role: "moderator" });
  await adminEnroll(page, mod.email);
  await expect(page.getByRole("link", { name: adminCopy.nav.sources })).toHaveCount(0);
  for (const path of ["/admin/sources", "/admin/audit"]) {
    expect((await page.goto(path))?.status()).toBe(403);
  }
});

test("8 hours without admin activity force a new admin login (AC-M1-16)", async ({ page }) => {
  const boss = await createUser("idle", { role: "admin" });
  await adminEnroll(page, boss.email);
  const old = new Date(Date.now() - 9 * 3600_000).toISOString();
  expect((await admin().from("admin_sessions").update({ last_seen_at: old }).eq("user_id", boss.id)).error).toBeNull();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login\?expired=1$/);
  await expect(page.getByText(adminCopy.expired)).toBeVisible();
});
