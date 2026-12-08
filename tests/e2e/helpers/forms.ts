import type { Page } from "@playwright/test";
import { authCopy, authFields } from "@/lib/i18n/copy/auth";
import { E2E_PASSWORD } from "./users";

/** Text field by accessible name (labels carry a visual " *" for required fields). */
export const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });

export async function loginAs(page: Page, email: string, password = E2E_PASSWORD, remember = false) {
  await page.goto("/login");
  await field(page, authFields.email).fill(email);
  await field(page, authFields.password).fill(password);
  if (remember) await page.getByLabel(authFields.remember).check();
  await page.getByRole("button", { name: authCopy.loginSubmit }).click();
}

/** Fills and submits the register form with a valid password and all consents. */
export async function fillRegister(page: Page, email: string, birthdate: string, password = E2E_PASSWORD) {
  const [y, m, d] = birthdate.split("-");
  await field(page, authFields.email).fill(email);
  await field(page, authFields.password).fill(password);
  await field(page, authFields.confirmPassword).fill(password);
  await field(page, authFields.displayName).fill("Бат Болд");
  await page.getByLabel(authFields.year, { exact: true }).selectOption(y!);
  await page.getByLabel(authFields.month, { exact: true }).selectOption(m!);
  await page.getByLabel(authFields.day, { exact: true }).selectOption(d!);
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await page.getByRole("button", { name: authCopy.registerSubmit }).click();
}
