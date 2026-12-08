import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { authCopy, authFields } from "@/lib/i18n/copy/auth";
import { deletionCopy, settingsCopy } from "@/lib/i18n/copy/settings";
import { loginAs } from "./helpers/forms";
import { mailCount } from "./helpers/inbucket";
import { refreshWorks } from "./helpers/session";
import { createUser, E2E_PASSWORD, fakeIp, uniqueEmail } from "./helpers/users";

// AC-M1-10, AC-M1-12, AC-M1-19, AC-M1-20 (+ AC-M1-20a restricted deactivated session).

const section = (page: Page, title: string) => page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) });

async function signedInSettings(page: Page, tag: string) {
  const user = await createUser(tag);
  await loginAs(page, user.email);
  await expect(page).toHaveURL(/\/feed$/);
  await page.goto("/settings");
  return user;
}

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
});

test("settings has no axe violations", async ({ page }) => {
  await signedInSettings(page, "axe");
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test("change password needs the current one; the new one works", async ({ page, context }) => {
  const user = await signedInSettings(page, "chpw");
  const s = section(page, settingsCopy.passwordSection);
  await s.getByRole("textbox", { name: authFields.currentPassword, exact: true }).fill(E2E_PASSWORD);
  await s.getByRole("textbox", { name: authFields.newPassword, exact: true }).fill("Changed-pass-42");
  await s.getByRole("textbox", { name: authFields.confirmPassword, exact: true }).fill("Changed-pass-42");
  await s.getByRole("button", { name: settingsCopy.passwordSubmit }).click();
  await expect(s.getByText(authCopy.passwordChanged)).toBeVisible();
  await context.clearCookies();
  await loginAs(page, user.email, "Changed-pass-42");
  await expect(page).toHaveURL(/\/feed$/);
});

test("change email mails the new address; the old email still signs in", async ({ page, context }) => {
  const user = await signedInSettings(page, "chmail");
  const next = uniqueEmail("newmail");
  const s = section(page, settingsCopy.emailSection);
  await s.getByRole("textbox", { name: authFields.newEmail, exact: true }).fill(next);
  await s.getByRole("textbox", { name: authFields.currentPassword, exact: true }).fill(E2E_PASSWORD);
  await s.getByRole("button", { name: settingsCopy.emailSubmit }).click();
  await expect(s.getByText(authCopy.emailChangePending)).toBeVisible();
  await expect.poll(() => mailCount(next)).toBeGreaterThan(0);
  await context.clearCookies();
  await loginAs(page, user.email);
  await expect(page).toHaveURL(/\/feed$/);
});

test("export needs re-auth and downloads only the user's own JSON", async ({ page }) => {
  expect((await page.request.get("/api/me/export")).status()).toBe(401);
  const user = await signedInSettings(page, "export");
  expect((await page.request.get("/api/me/export")).status()).toBe(401);
  const s = section(page, settingsCopy.exportSection);
  await s.getByRole("textbox", { name: authFields.currentPassword, exact: true }).fill(E2E_PASSWORD);
  const [download] = await Promise.all([page.waitForEvent("download"), s.getByRole("button", { name: settingsCopy.exportSubmit }).click()]);
  const data = JSON.parse(await readFile((await download.path())!, "utf8"));
  expect(data.account.email).toBe(user.email);
  expect(data.profile.display_name).toBeTruthy();
  expect(data.consents.map((c: { kind: string }) => c.kind).sort()).toEqual(["cross_border", "privacy", "terms"]);
  expect(JSON.stringify(data)).not.toMatch(/avatar_path|_path"|selfie/);
});

test("delete deactivates; the session is held on the deletion page until cancel", async ({ page, context }) => {
  const user = await signedInSettings(page, "delete");
  const s = section(page, settingsCopy.deleteSection);
  await s.getByRole("textbox", { name: authFields.currentPassword, exact: true }).fill(E2E_PASSWORD);
  await s.getByLabel(settingsCopy.deleteConfirm).check();
  await s.getByRole("button", { name: settingsCopy.deleteSubmit }).click();
  await expect(page).toHaveURL(/\/settings\/deletion$/);
  await expect(page.getByText(/\d{4}\.\d{2}\.\d{2}/)).toBeVisible();

  for (const path of ["/feed", "/settings", "/"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/settings\/deletion$/);
  }
  await context.clearCookies();
  await loginAs(page, user.email);
  await expect(page).toHaveURL(/\/settings\/deletion$/);

  await page.waitForLoadState("networkidle"); // hydrated: an earlier click does nothing
  await page.getByRole("button", { name: deletionCopy.cancel }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await page.goto("/feed");
  await expect(page).toHaveURL(/\/feed$/);
});

test("logout everywhere revokes the other device's refresh token (AC-M1-10)", async ({ page, browser }) => {
  const user = await signedInSettings(page, "everywhere");
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await otherPage.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
  await loginAs(otherPage, user.email);
  await expect(otherPage).toHaveURL(/\/feed$/);
  const cookies = await other.cookies();
  expect(await refreshWorks(cookies)).toBe(true);

  await page.getByRole("button", { name: authCopy.logoutEverywhere }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await refreshWorks(cookies)).toBe(false);
  await other.close();
});
