// ID verification E2E steps (AC-M1-30..38): user consent + uploads + submit, staff review.
import { expect, type Browser, type Page } from "@playwright/test";
import { qrPng } from "@/lib/qr-png";
import { verificationCopy as t } from "@/lib/i18n/copy/verification";
import { reviewCopy as r } from "@/lib/i18n/copy/verification-admin";
import { admin } from "../../rls/harness/admin";
import { adminEnroll } from "./admin";
import { field, loginAs } from "./forms";
import { createUser, fakeIp } from "./users";

const LETTERS = "АБВГДЕЖЗИКЛМНОӨПРСТУҮФХЦЧШЭЮЯ";
const pick = (n: number) => Math.floor(Math.random() * n);
const pad = (n: number) => String(n).padStart(2, "0");

/** A random valid register number, unique enough across runs (HMACs persist in the DB). */
export function randomRegister(): string {
  const letters = LETTERS[pick(LETTERS.length)]! + LETTERS[pick(LETTERS.length)]!;
  return `${letters}${pad(50 + pick(50))}${pad(1 + pick(12))}${pad(1 + pick(28))}${pad(pick(100))}`;
}

/** A real PNG (a QR picture) the browser can decode and re-encode. */
export const photo = async (name: string) => ({ name, mimeType: "image/png", buffer: await qrPng(name, 320) });

/** Fresh Main user signed in on `page`. */
export async function signedInUser(page: Page, tag: string) {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
  const user = await createUser(tag);
  await loginAs(page, user.email);
  await expect(page).toHaveURL(/\/feed$/);
  return user;
}

/** From /verify: consent (when shown), both uploads, submit; ends on the pending panel. */
export async function submitId(page: Page) {
  await page.goto("/verify");
  const consent = page.getByLabel(t.consentLabel);
  await consent.check();
  await page.getByRole("button", { name: t.continue }).click();
  await page.getByLabel(t.frontLabel).setInputFiles(await photo("front.png"));
  await page.getByLabel(t.selfieLabel).setInputFiles(await photo("selfie.png"));
  await expect(page.getByText(t.uploaded)).toHaveCount(2, { timeout: 15_000 });
  await page.getByRole("button", { name: t.submit }).click();
  await expect(page.getByRole("heading", { name: t.pendingTitle })).toBeVisible();
}

export async function pendingRequestId(userId: string): Promise<string> {
  const { data } = await admin().from("verification_requests").select("id").eq("user_id", userId).eq("status", "pending").single();
  return data!.id;
}

/** A second browser context with a staff member signed in at AAL2. */
export async function reviewer(browser: Browser, role: "admin" | "moderator" = "moderator") {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
  const staff = await createUser(`rev-${role}`, { role });
  await adminEnroll(page, staff.email);
  return { page, staff, close: () => context.close() };
}

/** On the review page: wait for both images, then approve with a register number. */
export async function approve(page: Page, requestId: string, registerNumber: string) {
  await page.goto(`/admin/verification/${requestId}`);
  await expect(page.getByRole("img", { name: r.front })).toBeVisible();
  await expect(page.getByRole("img", { name: r.selfie })).toBeVisible();
  await field(page, r.registerNumber).fill(registerNumber);
  await page.getByRole("button", { name: r.submitDecision }).click();
}

export async function reject(page: Page, requestId: string, reason: "blurry" | "mismatch" | "expired") {
  await page.goto(`/admin/verification/${requestId}`);
  await page.getByLabel(r.reject).check();
  await page.getByLabel(r.reasonCode).selectOption(reason);
  await page.getByRole("button", { name: r.submitDecision }).click();
  await expect(page).toHaveURL(/\/admin\/verification$/);
}
