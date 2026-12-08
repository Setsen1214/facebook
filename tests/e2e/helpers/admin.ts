import { expect, type Page } from "@playwright/test";
import { adminCopy } from "@/lib/i18n/copy/admin";
import { authFields } from "@/lib/i18n/copy/auth";
import { mfaCopy } from "@/lib/i18n/copy/mfa";
import { admin } from "../../rls/harness/admin";
import { field } from "./forms";
import { totp } from "./totp";
import { E2E_PASSWORD } from "./users";

// Admin login through /admin/login with TOTP (AC-M1-14, AC-M1-15).

export async function adminPassword(page: Page, email: string, password = E2E_PASSWORD) {
  await page.goto("/admin/login");
  await field(page, authFields.email).fill(email);
  await field(page, authFields.password).fill(password);
  await page.getByRole("button", { name: adminCopy.loginSubmit }).click();
}

async function submitCode(page: Page, code: string) {
  await field(page, mfaCopy.codeLabel).fill(code);
  await page.getByRole("button", { name: mfaCopy.submit }).click();
}

/** First admin login: password, forced enrolment; returns the TOTP secret. */
export async function adminEnroll(page: Page, email: string): Promise<string> {
  await adminPassword(page, email);
  return finishEnroll(page);
}

/** On the enrolment step: reads the secret, sends the first code, lands on /admin. */
export async function finishEnroll(page: Page): Promise<string> {
  await expect(page.getByRole("heading", { name: mfaCopy.enrollTitle })).toBeVisible();
  const secret = (await page.getByTestId("totp-secret").innerText()).trim();
  await submitCode(page, totp(secret));
  await expect(page).toHaveURL(/\/admin$/);
  return secret;
}

/** Later admin login: password, then the TOTP challenge. */
export async function adminChallenge(page: Page, email: string, secret: string) {
  await adminPassword(page, email);
  await expect(page.getByRole("heading", { name: mfaCopy.challengeTitle })).toBeVisible();
  await submitCode(page, totp(secret));
  await expect(page).toHaveURL(/\/admin$/);
}

/** Number of admin_audit_log rows for an action on a target (AC-M1-18). */
export async function audited(action: string, targetId: string): Promise<number> {
  const { data } = await admin().from("admin_audit_log").select("id").eq("action", action).eq("target_id", targetId);
  return (data ?? []).length;
}
