import { expect, test } from "@playwright/test";
import { verificationCopy as t } from "@/lib/i18n/copy/verification";
import { reviewCopy as r } from "@/lib/i18n/copy/verification-admin";
import { admin } from "../rls/harness/admin";
import { approve, pendingRequestId, randomRegister, reject, reviewer, signedInUser, submitId } from "./helpers/verification";

// AC-M1-35, AC-M1-36, AC-M1-37: reject with reason and resubmit, lock on the third
// rejection, admin unlock with reason, duplicate register number.

test("reject, resubmit, third rejection locks, an admin unlocks", async ({ page, browser }) => {
  const user = await signedInUser(page, "ver-rej");
  await submitId(page);
  const boss = await reviewer(browser, "admin");
  await reject(boss.page, await pendingRequestId(user.id), "blurry");

  await page.reload();
  await expect(page.getByRole("heading", { name: t.rejectedTitle })).toBeVisible();
  await expect(page.getByText(t.reasons.blurry)).toBeVisible();
  await submitId(page);

  await admin().from("verifications").update({ rejection_count: 2 }).eq("user_id", user.id);
  await reject(boss.page, await pendingRequestId(user.id), "mismatch");
  await page.reload();
  await expect(page.getByRole("heading", { name: t.lockedTitle })).toBeVisible();

  await boss.page.goto("/admin/verification");
  const form = boss.page.getByRole("form", { name: new RegExp(r.unlockTitle) }).first();
  await expect(form).toBeVisible();
  const mine = boss.page.locator(`form:has(input[name="userId"][value="${user.id}"])`);
  await mine.getByRole("textbox", { name: r.unlockReason }).fill("Утсаар шалгасан");
  await mine.getByRole("button", { name: r.unlockSubmit }).click();
  await expect(mine).toHaveCount(0);
  await boss.close();

  await page.reload();
  await expect(page.getByRole("heading", { name: t.rejectedTitle })).toBeVisible();
  const audit = await admin().from("admin_audit_log").select("id").eq("action", "verification_unlock").eq("target_id", user.id);
  expect(audit.data).toHaveLength(1);
});

test("the same register number on a second account is a duplicate (AC-M1-37)", async ({ page, browser }) => {
  const first = await signedInUser(page, "ver-dup1");
  await submitId(page);
  const mod = await reviewer(browser);
  const number = randomRegister();
  await approve(mod.page, await pendingRequestId(first.id), number);
  await expect(mod.page).toHaveURL(/\/admin\/verification$/);

  const ctx = await browser.newContext();
  const second = await ctx.newPage();
  const other = await signedInUser(second, "ver-dup2");
  await submitId(second);
  const rid = await pendingRequestId(other.id);
  await approve(mod.page, rid, number);
  await expect(mod.page.getByText(r.duplicate)).toBeVisible();
  const row = await admin().from("verification_requests").select("status, flagged_duplicate").eq("id", rid).single();
  expect(row.data).toEqual({ status: "pending", flagged_duplicate: true });
  await mod.page.reload();
  await expect(mod.page.getByText(r.duplicateFlag)).toBeVisible();
  await ctx.close();
  await mod.close();
});
