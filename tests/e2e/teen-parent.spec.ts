import { expect, test } from "@playwright/test";
import { teenCopy } from "@/lib/i18n/copy/teen";
import { parentCopy } from "@/lib/i18n/copy/teen-parent";
import { admin } from "../rls/harness/admin";
import { axeViolations, signIn } from "./helpers/social";
import { approvedTeen, befriend, signInTeen, teenFlagOn } from "./helpers/teen";

// T-M5-38 (AC-M5-01..03, AC-M5-14, AC-M5-15): space redirects, the parent dashboard (friends,
// groups, settings; no messages), and FORBIDDEN on the teen's conversation.
test.beforeAll(teenFlagOn);

test("a teen is kept in /teen; Main users and parents are kept out of it", async ({ page, browser }) => {
  const { teen, parent } = await approvedTeen("tpr");
  await signInTeen(page, teen);
  for (const path of ["/feed", "/market", "/news", "/parent"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL(/\/teen$/);
  }
  const nav = page.getByRole("navigation").filter({ has: page.getByRole("link", { name: teenCopy.nav.friends }) }).first();
  expect(await nav.getByRole("link").count()).toBeLessThanOrEqual(5);

  const ctx = await browser.newContext();
  const pp = await ctx.newPage();
  await signIn(pp, parent);
  for (const path of ["/teen", "/teen/messages", "/teen/friends"]) {
    await pp.goto(path);
    await expect(pp, path).toHaveURL(/\/feed$/);
  }
  const api = await pp.request.get("/api/teen/feed");
  expect(api.status()).toBe(404);
  await ctx.close();
});

test("parent dashboard: friends, groups and settings only; the teen's DMs are FORBIDDEN", async ({ page }) => {
  const [{ teen, parent }, { teen: friend }] = await Promise.all([approvedTeen("tpd"), approvedTeen("tpdf")]);
  await befriend(teen.id, friend.id);
  const name = `Зураг ${Date.now()}`;
  const g = await admin().from("teen_groups").insert({ name, kind: "hobby", created_by: teen.id }).select("id").single();
  await admin().from("teen_groups").update({ status: "active" }).eq("id", g.data!.id);
  await admin().from("teen_settings").update({ dm_allowed: true }).in("teen_id", [teen.id, friend.id]);

  await signIn(page, parent);
  await page.goto("/parent");
  await expect(page.getByText(parentCopy.messagesPrivate)).toBeVisible();
  await expect(page.getByText(name)).toBeVisible();
  await expect(page.locator('main a[href*="messages"]')).toHaveCount(0);
  expect(await axeViolations(page)).toEqual([]);

  await page.getByLabel(parentCopy.dm).uncheck();
  await page.getByRole("button", { name: parentCopy.save }).click();
  await expect(page.getByText(parentCopy.saved)).toBeVisible();
  const settings = await admin().from("teen_settings").select("dm_allowed").eq("teen_id", teen.id).single();
  expect(settings.data?.dm_allowed).toBe(false);

  await page.getByRole("button", { name: parentCopy.removeFriend }).click();
  await expect(page.getByText(parentCopy.noFriends)).toBeVisible();
});

test("GET /api/messages for a teen conversation is FORBIDDEN for the parent", async ({ page }) => {
  const [{ teen, parent }, { teen: friend }] = await Promise.all([approvedTeen("tpm"), approvedTeen("tpmf")]);
  await befriend(teen.id, friend.id);
  const [lo, hi] = teen.id < friend.id ? [teen.id, friend.id] : [friend.id, teen.id];
  const c = await admin().from("conversations").insert({ user_lo: lo, user_hi: hi, kind: "teen", created_by: teen.id }).select("id").single();
  if (c.error) throw new Error(`teen conversation failed: ${c.error.message}`);
  await admin().from("messages").insert({ conversation_id: c.data.id, sender_id: teen.id, body: "Нууц" });
  await signIn(page, parent);
  const res = await page.request.get(`/api/messages?conversationId=${c.data.id}`);
  expect(res.status()).toBe(403);
  expect(await res.text()).not.toContain("Нууц");
});
