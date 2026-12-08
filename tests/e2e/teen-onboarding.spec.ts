import { expect, test } from "@playwright/test";
import { teenCopy, teenLinkCopy } from "@/lib/i18n/copy/teen";
import { parentCopy } from "@/lib/i18n/copy/teen-parent";
import { teenSocialCopy } from "@/lib/i18n/copy/teen-social";
import { teenErrors } from "@/lib/i18n/copy/teen-errors";
import { field, fillRegister } from "./helpers/forms";
import { latestAuthLink } from "./helpers/inbucket";
import { axeViolations, mainUser, signIn } from "./helpers/social";
import { outboxLink, teenFlagOn } from "./helpers/teen";
import { birthdateForAge, fakeIp, uniqueEmail } from "./helpers/users";

// T-M5-36 (AC-M5-04..07): flag on, a 14-year-old registers, waits, invites a parent by
// email (local outbox), the verified parent attests and accepts, then the teen can post.
test.beforeAll(teenFlagOn);
test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
});

test("teen registers, is locked until a verified parent approves, then posts", async ({ page, browser, baseURL }) => {
  const email = uniqueEmail("teenreg");
  await page.goto("/register");
  await fillRegister(page, email, birthdateForAge(14));
  await expect(page).toHaveURL(/\/verify-email$/);
  await page.goto(await latestAuthLink(email, baseURL!));
  await expect(page).toHaveURL(/\/teen$/);
  await expect(page.getByRole("heading", { name: teenCopy.pendingTitle })).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);

  // Pre-approval lock: friend requests are refused with the "not approved" message.
  await page.goto("/teen/friends");
  await field(page, teenSocialCopy.codeLabel).fill("ABCDEFGH");
  await page.getByRole("button", { name: teenSocialCopy.addSubmit }).click();
  await expect(page.getByText(teenErrors.not_approved)).toBeVisible();

  const parent = await mainUser("teenpar");
  await page.goto("/teen/link-parent");
  await field(page, teenLinkCopy.email).fill(parent.email);
  await page.getByRole("button", { name: teenLinkCopy.submit }).click();
  await expect(page.getByText(teenLinkCopy.sent)).toBeVisible();
  await expect(page.getByText(teenLinkCopy.status.invited)).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);

  const link = await outboxLink(parent.email);
  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  await p2.goto(link);
  await expect(p2.getByText(parentCopy.loginFirst)).toBeVisible();
  await signIn(p2, parent);
  await p2.goto(link);
  await expect(p2.getByText(/Хүүхэд: Бат Болд/)).toBeVisible();
  expect(await axeViolations(p2)).toEqual([]);
  await p2.getByLabel(parentCopy.attest).check();
  await p2.getByLabel(parentCopy.consent).check();
  await p2.getByRole("button", { name: parentCopy.accept }).click();
  await expect(p2).toHaveURL(/\/parent$/);
  await expect(p2.getByText(parentCopy.messagesPrivate)).toBeVisible();
  await expect(p2.getByRole("heading", { name: "Бат Болд" })).toBeVisible();
  expect(await axeViolations(p2)).toEqual([]);
  // The link works once.
  await p2.goto(link);
  await expect(p2.getByText(teenErrors.invalid_token)).toBeVisible();
  await ctx.close();

  await page.goto("/teen");
  await field(page, teenCopy.composerBody).fill("Анхны нийтлэл");
  await page.getByRole("button", { name: teenCopy.composerSubmit }).click();
  await expect(page.getByText(teenCopy.posted)).toBeVisible();
  await expect(page.getByRole("article").filter({ hasText: "Анхны нийтлэл" })).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
});
