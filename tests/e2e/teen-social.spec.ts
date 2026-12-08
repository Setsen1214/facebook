import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { teenCopy } from "@/lib/i18n/copy/teen";
import { teenSocialCopy as s } from "@/lib/i18n/copy/teen-social";
import { admin } from "../rls/harness/admin";
import { field } from "./helpers/forms";
import { axeViolations } from "./helpers/social";
import { approvedTeen, befriend, signInTeen, teenFlagOn } from "./helpers/teen";
import { moderator, moderatorApproves } from "./helpers/teen-staff";
import { photo } from "./helpers/verification";

// T-M5-37 (AC-M5-09, AC-M5-11, AC-M5-12): friends by handle code, DMs between friends,
// pre-moderated groups and image posts, infinite teen feed.
test.beforeAll(teenFlagOn);

test("friend request by code, accept, then a DM between friends", async ({ page, browser }) => {
  const [{ teen: a }, { teen: b }] = await Promise.all([approvedTeen("tsa"), approvedTeen("tsb")]);
  await signInTeen(page, a);
  await page.goto("/teen/friends");
  await field(page, s.codeLabel).fill(b.handleCode);
  await page.getByRole("button", { name: s.addSubmit }).click();
  await expect(page.getByText(s.requestSent)).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);

  const ctx = await browser.newContext();
  const pb = await ctx.newPage();
  await signInTeen(pb, b);
  await pb.goto("/teen/friends");
  await pb.getByRole("button", { name: s.accept }).click();
  await pb.getByRole("button", { name: s.message }).click();
  await expect(pb).toHaveURL(/\/teen\/messages\?c=/);
  await field(pb, s.messageLabel).fill("Сайн уу, найз аа");
  await pb.getByRole("button", { name: s.send }).click();
  await expect(pb.getByRole("log").getByText("Сайн уу, найз аа")).toBeVisible();
  expect(await axeViolations(pb)).toEqual([]);
  await ctx.close();

  await page.goto("/teen/messages");
  await page.getByRole("list", { name: s.messagesTitle }).getByRole("link").first().click();
  await expect(page.getByRole("log").getByText("Сайн уу, найз аа")).toBeVisible();
});

test("new groups and image posts wait for staff approval", async ({ page, browser }) => {
  const [{ teen: a }, { teen: b }] = await Promise.all([approvedTeen("tga"), approvedTeen("tgb")]);
  await befriend(a.id, b.id);
  const name = `Шатар ${randomUUID().slice(0, 6)}`;
  await signInTeen(page, a);
  await page.goto("/teen/groups/new");
  await field(page, s.groupName).fill(name);
  await page.getByRole("button", { name: s.groupSubmit }).click();
  await expect(page.getByText(s.groupCreated)).toBeVisible();
  await page.goto("/teen/groups");
  await expect(page.getByRole("article").filter({ hasText: name }).getByText(s.groupPending)).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);

  const body = `Миний зураг ${randomUUID().slice(0, 6)}`;
  await page.goto("/teen");
  await field(page, teenCopy.composerBody).fill(body);
  await page.getByLabel(teenCopy.composerImages).setInputFiles(await photo("teen.png"));
  await expect(page.getByRole("button", { name: teenCopy.removeImage })).toBeVisible();
  await expect(page.getByText(teenCopy.uploading)).toHaveCount(0);
  await page.getByRole("button", { name: teenCopy.composerSubmit }).click();
  await expect(page.getByText(teenCopy.postedPending)).toBeVisible();
  await expect(page.getByRole("article").filter({ hasText: body }).getByText(teenCopy.pendingReview)).toBeVisible();

  const ctx = await browser.newContext();
  const pb = await ctx.newPage();
  await signInTeen(pb, b);
  await expect(pb.getByText(body)).toHaveCount(0);

  const staff = await browser.newContext();
  const ps = await staff.newPage();
  await moderator(ps);
  await moderatorApproves(ps, name);
  await moderatorApproves(ps, body);
  await staff.close();

  await pb.reload();
  await expect(pb.getByRole("article").filter({ hasText: body }).getByRole("img")).toBeVisible();
  await ctx.close();
  await page.goto("/teen/groups");
  await expect(page.getByRole("article").filter({ hasText: name }).getByText(s.groupPending)).toHaveCount(0);
});

test("the teen feed loads more posts on scroll", async ({ page }) => {
  const [{ teen: a }, { teen: b }] = await Promise.all([approvedTeen("tfa"), approvedTeen("tfb")]);
  await befriend(a.id, b.id);
  const start = Date.now() - 30 * 60_000;
  const rows = Array.from({ length: 22 }, (_, i) => ({ author_id: b.id, kind: "hobby", body: `Нийтлэл ${i}`, created_at: new Date(start + i * 60_000).toISOString() }));
  const { error } = await admin().from("teen_posts").insert(rows);
  if (error) throw new Error(`seed teen posts failed: ${error.message}`);
  await signInTeen(page, a);
  const posts = page.getByRole("list", { name: teenCopy.feedLabel }).getByRole("article");
  await expect(posts).toHaveCount(15);
  await posts.last().scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 5000);
  await expect(posts).toHaveCount(22);
});
