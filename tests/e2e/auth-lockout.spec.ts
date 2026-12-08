import { expect, test } from "@playwright/test";
import { authErrors } from "@/lib/i18n/copy/auth";
import { errorMessages } from "@/lib/i18n/copy/errors";
import { fillRegister, loginAs } from "./helpers/forms";
import { birthdateForAge, createUser, fakeIp, uniqueEmail } from "./helpers/users";

// AC-M1-07 (email and IP lockout) and AC-M1-21 (register limit). Each test uses its own
// x-forwarded-for address, so IP counters never leak between tests.

const blocked = (page: import("@playwright/test").Page) => page.getByText(errorMessages.RATE_LIMITED);

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
});

test("5 failures for one email block it, even with the right password", async ({ page }) => {
  const user = await createUser("lock");
  for (let i = 0; i < 5; i++) {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
    await loginAs(page, user.email, `Wrong-pass-${i}1`);
    await expect(page.getByText(authErrors.loginFailed)).toBeVisible();
  }
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
  await loginAs(page, user.email);
  await expect(blocked(page)).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("unknown and known emails get the same failure message", async ({ page }) => {
  const user = await createUser("same");
  await loginAs(page, uniqueEmail("nobody"), "Wrong-pass-11");
  await expect(page.getByText(authErrors.loginFailed)).toBeVisible();
  const unknown = await page.locator("form").innerText();
  await loginAs(page, user.email, "Wrong-pass-11");
  await expect(page.getByText(authErrors.loginFailed)).toBeVisible();
  expect(await page.locator("form").innerText()).toBe(unknown);
});

test("5 failures from one IP block that IP for other accounts", async ({ page }) => {
  const user = await createUser("ipvictim");
  for (let i = 0; i < 5; i++) {
    await loginAs(page, uniqueEmail(`ip${i}`), "Wrong-pass-11");
    await expect(page.getByText(authErrors.loginFailed)).toBeVisible();
  }
  await loginAs(page, user.email);
  await expect(blocked(page)).toBeVisible();
});

test("registration is limited to 5 per hour per IP (AC-M1-21)", async ({ page }) => {
  for (let i = 0; i < 6; i++) {
    await page.goto("/register");
    await fillRegister(page, uniqueEmail(`rl${i}`), birthdateForAge(12));
    // Under-13 attempts still count, and create nothing.
    await expect(i < 5 ? page.getByText(authErrors.underAge) : blocked(page)).toBeVisible();
  }
});
