import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { authCopy, authErrors, authFields } from "@/lib/i18n/mn/auth";
import { field, fillRegister, loginAs } from "./helpers/forms";
import { latestAuthLink } from "./helpers/inbucket";
import { birthdateForAge, createUser, fakeIp, uniqueEmail, userExists } from "./helpers/users";

// AC-M1-01, AC-M1-03, AC-M1-04, AC-M1-05, AC-M1-06 through the real forms and local mail.

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
});

test("register, unconfirmed login prompts resend, confirm by email, then log in", async ({ page, context, baseURL }) => {
  const email = uniqueEmail("reg");
  await page.goto("/register");
  await fillRegister(page, email, birthdateForAge(30));
  await expect(page).toHaveURL(/\/verify-email$/);

  await loginAs(page, email);
  await expect(page.getByText(authErrors.emailNotConfirmed)).toBeVisible();
  await expect(page.getByRole("link", { name: authCopy.resend })).toBeVisible();

  await page.goto(await latestAuthLink(email, baseURL!));
  await expect(page).toHaveURL(/\/feed$/);

  await context.clearCookies();
  await loginAs(page, email);
  await expect(page).toHaveURL(/\/feed$/);
});

test("show-password toggle switches the field type from the keyboard", async ({ page }) => {
  await page.goto("/register");
  const pw = field(page, authFields.password);
  await expect(pw).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: authFields.showPassword }).first().focus();
  await page.keyboard.press("Enter");
  await expect(pw).toHaveAttribute("type", "text");
  await expect(page.getByRole("button", { name: authFields.hidePassword })).toBeVisible();
});

test("under 13 is rejected and no account is created", async ({ page }) => {
  const email = uniqueEmail("u13");
  await page.goto("/register");
  await fillRegister(page, email, birthdateForAge(12));
  await expect(page.getByText(authErrors.underAge)).toBeVisible();
  expect(await userExists(email)).toBe(false);
});

test("13-15 sees the coming-soon message while teen_space is off", async ({ page }) => {
  const email = uniqueEmail("teen");
  await page.goto("/register");
  await fillRegister(page, email, birthdateForAge(14));
  await expect(page.getByText(authErrors.teenComingSoon)).toBeVisible();
  expect(await userExists(email)).toBe(false);
});

// Staff are sent to /admin; the admin gate first asks for TOTP on /admin/login (AC-M1-15).
test.describe("login redirects by space and role (AC-M1-06)", () => {
  const cases = [
    { tag: "main", options: {}, target: /\/feed$/ },
    { tag: "teenspace", options: { birthdate: birthdateForAge(14) }, target: /\/teen$/ },
    { tag: "admin", options: { role: "admin" as const }, target: /\/admin\/login$/ },
    { tag: "mod", options: { role: "moderator" as const }, target: /\/admin\/login$/ },
  ];
  for (const c of cases) {
    test(`${c.tag} lands on ${c.target.source}`, async ({ page }) => {
      const user = await createUser(c.tag, c.options);
      await loginAs(page, user.email);
      await expect(page).toHaveURL(c.target);
    });
  }
});

test("auth pages have no axe violations (WCAG 2.1 A/AA)", async ({ page }) => {
  for (const path of ["/register", "/login", "/forgot-password", "/verify-email", "/reset-password"]) {
    await page.goto(path);
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(result.violations.map((v) => `${path} ${v.id}: ${v.help}`)).toEqual([]);
  }
});
