import { expect, test, type BrowserContext } from "@playwright/test";
import { authCopy, authFields } from "@/lib/i18n/copy/auth";
import { field, loginAs } from "./helpers/forms";
import { latestAuthLink, mailCount } from "./helpers/inbucket";
import { createUser, E2E_PASSWORD, fakeIp, uniqueEmail } from "./helpers/users";

// AC-M1-09 cookie flags, AC-M1-11 reset flow. Logout everywhere (AC-M1-10) is in settings.spec.ts.

const authCookies = async (context: BrowserContext) =>
  (await context.cookies()).filter((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
});

test("without remember-me the auth cookie is a session cookie: HttpOnly, Secure, Lax", async ({ page, context }) => {
  const user = await createUser("sess");
  await loginAs(page, user.email);
  await expect(page).toHaveURL(/\/feed$/);
  const cookies = await authCookies(context);
  expect(cookies.length).toBeGreaterThan(0);
  for (const c of cookies) {
    expect(c).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax", expires: -1 });
  }
});

test("with remember-me the auth cookie persists for about 30 days", async ({ page, context }) => {
  const user = await createUser("remember");
  await loginAs(page, user.email, E2E_PASSWORD, true);
  await expect(page).toHaveURL(/\/feed$/);
  const in29Days = Date.now() / 1000 + 29 * 86_400;
  for (const c of await authCookies(context)) {
    expect(c).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
    expect(c.expires).toBeGreaterThan(in29Days);
  }
});

test("forgot password answers the same for unknown emails and sends no mail", async ({ page }) => {
  const email = uniqueEmail("ghost");
  await page.goto("/forgot-password");
  await field(page, authFields.email).fill(email);
  await page.getByRole("button", { name: authCopy.forgotSubmit }).click();
  await expect(page.getByText(authCopy.forgotSent)).toBeVisible();
  expect(await mailCount(email)).toBe(0);
});

test("reset link sets a new password; the old one stops working", async ({ page, context, baseURL }) => {
  const user = await createUser("reset");
  await page.goto("/forgot-password");
  await field(page, authFields.email).fill(user.email);
  await page.getByRole("button", { name: authCopy.forgotSubmit }).click();
  await expect(page.getByText(authCopy.forgotSent)).toBeVisible();

  await page.goto(await latestAuthLink(user.email, baseURL!));
  await expect(page).toHaveURL(/\/reset-password$/);
  const next = "Brand-new-pass-77";
  await field(page, authFields.newPassword).fill(next);
  await field(page, authFields.confirmPassword).fill(next);
  await page.getByRole("button", { name: authCopy.resetSubmit }).click();
  await expect(page.getByText(authCopy.resetDone)).toBeVisible();

  await context.clearCookies();
  await loginAs(page, user.email);
  await expect(page).toHaveURL(/\/login$/);
  await loginAs(page, user.email, next);
  await expect(page).toHaveURL(/\/feed$/);
});
