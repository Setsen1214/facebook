import { expect, test } from "@playwright/test";
import { authFields } from "@/lib/i18n/copy/auth";
import { notificationsCopy } from "@/lib/i18n/copy/dm";
import { settingsCopy } from "@/lib/i18n/copy/settings";
import { teenSocialCopy as s } from "@/lib/i18n/copy/teen-social";
import { admin } from "../rls/harness/admin";
import { setBirthdate, ubDate } from "../rls/harness/teen";
import { loginAs } from "./helpers/forms";
import { approvedTeen, befriend, signInTeen, teenFlagOn } from "./helpers/teen";
import { E2E_PASSWORD, fakeIp } from "./helpers/users";

// T-M5-39 (AC-M5-17..19, AC-M5-22): promotion at login on the 16th birthday, no teen content
// afterwards; a teen's own deletion tombstones their teen DMs.
test.beforeAll(teenFlagOn);
test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
});

test("on the 16th birthday the next login moves the teen to Main with a verify banner", async ({ page }) => {
  const [{ teen: a }, { teen: b }] = await Promise.all([approvedTeen("tpra"), approvedTeen("tprb")]);
  await befriend(a.id, b.id);
  await setBirthdate(a.id, ubDate(16));
  await loginAs(page, a.email);
  await expect(page).toHaveURL(/\/feed$/);
  await expect(page.getByRole("status").filter({ hasText: notificationsCopy.promotion })).toBeVisible();
  const profile = await admin().from("profiles").select("space").eq("id", a.id).single();
  expect(profile.data?.space).toBe("main");

  await page.goto("/teen");
  await expect(page).toHaveURL(/\/feed$/);
  expect((await page.request.get("/api/teen/feed")).status()).toBe(404);
  const link = await admin().from("parent_links").select("status, revoke_reason").eq("teen_id", a.id).single();
  expect(link.data).toEqual({ status: "revoked", revoke_reason: "promoted" });
});

test("a teen deleting the account tombstones their teen DMs for the friend", async ({ page, browser }) => {
  const [{ teen: c }, { teen: d }] = await Promise.all([approvedTeen("tdc"), approvedTeen("tdd")]);
  await befriend(c.id, d.id);
  await admin().from("teen_settings").update({ dm_allowed: true }).in("teen_id", [c.id, d.id]);
  const [lo, hi] = c.id < d.id ? [c.id, d.id] : [d.id, c.id];
  const conv = await admin().from("conversations").insert({ user_lo: lo, user_hi: hi, kind: "teen", created_by: c.id }).select("id").single();
  await admin().from("messages").insert({ conversation_id: conv.data!.id, sender_id: c.id, body: "Устах зурвас" });

  await signInTeen(page, c);
  await page.goto("/settings");
  const section = page.locator("section").filter({ has: page.getByRole("heading", { name: settingsCopy.deleteSection, exact: true }) });
  await section.getByRole("textbox", { name: authFields.currentPassword, exact: true }).fill(E2E_PASSWORD);
  await section.getByLabel(settingsCopy.deleteConfirm).check();
  await section.getByRole("button", { name: settingsCopy.deleteSubmit }).click();
  await expect(page).toHaveURL(/\/settings\/deletion$/);
  // The 30-day grace ends with the daily anonymizer; run it now for this account.
  const anon = await admin().rpc("anonymize_user", { p_uid: c.id });
  expect(anon.error).toBeNull();

  const ctx = await browser.newContext();
  const pd = await ctx.newPage();
  await signInTeen(pd, d);
  await pd.goto(`/teen/messages?c=${conv.data!.id}`);
  await expect(pd.getByRole("log").getByText(s.deletedMessage)).toBeVisible();
  await expect(pd.getByText("Устах зурвас")).toHaveCount(0);
  await ctx.close();
});
