import { expect, test } from "@playwright/test";
import { adminReportsCopy as rc } from "@/lib/i18n/copy/admin-content";
import { adminUsersCopy as uc } from "@/lib/i18n/copy/admin-users";
import { errorMessages } from "@/lib/i18n/copy/errors";
import { reportsCopy } from "@/lib/i18n/copy/reports";
import { admin } from "../rls/harness/admin";
import { audited } from "./helpers/admin";
import { loginAs } from "./helpers/forms";
import { axeViolations, mainUser, signIn } from "./helpers/social";
import { fakeIp } from "./helpers/users";
import { reviewer } from "./helpers/verification";

// T-M2-69 (AC-M2-19..21, AC-M2-29): report decision with the reason shown to the author,
// ban blocks login with the reason, unban restores it. Every admin action leaves an audit
// row. Categories and moderator limits: admin-categories.spec.ts.

test("a moderator hides a reported post; the author sees the reason", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const [author, reporter] = await Promise.all([mainUser("aoa"), mainUser("aor")]);
  const post = (await admin().from("posts").insert({ author_id: author.id, body: "admin ops post" }).select("id").single()).data!.id;
  const created = new Date(Date.now() - 13 * 3_600_000).toISOString();
  const report = (await admin().from("reports").insert({ reporter_id: reporter.id, target_type: "post", target_id: post, reason: "minor_safety", created_at: created }).select("id").single()).data!.id;

  const mod = await reviewer(browser, "moderator");
  await mod.page.goto("/admin/reports");
  await expect(mod.page.getByTestId("report-row").first()).toContainText(reportsCopy.slaBreached);
  expect(await axeViolations(mod.page)).toEqual([]);
  await mod.page.goto(`/admin/reports/${report}`);
  await expect(mod.page.getByText("admin ops post")).toBeVisible();
  await mod.page.getByLabel(rc.contentAction).selectOption("hide");
  await mod.page.getByRole("textbox", { name: rc.reason }).fill("Хүүхдэд аюултай агуулга");
  await mod.page.getByRole("button", { name: rc.submit }).click();
  await expect(mod.page).toHaveURL(/\/admin\/reports$/);
  await mod.close();

  expect(await audited("decide_report", report)).toBe(1);
  expect(await audited("moderate_hide", post)).toBe(1);
  await signIn(page, author);
  await page.goto("/notifications");
  await expect(page.getByText("Хүүхдэд аюултай агуулга")).toBeVisible();
  await page.goto(`/u/${author.handle}`);
  await expect(page.getByRole("note").filter({ hasText: "Хүүхдэд аюултай агуулга" })).toBeVisible();
});

test("an admin bans a user: login is refused with the reason; unban restores it", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const target = await mainUser("aob");
  const adm = await reviewer(browser, "admin");
  await adm.page.goto("/admin/users");
  await adm.page.getByLabel(uc.searchLabel).fill(target.email);
  await adm.page.getByRole("button", { name: uc.searchSubmit }).click();
  await adm.page.getByTestId("user-row").first().click();
  await expect(adm.page).toHaveURL(new RegExp(`/admin/users/${target.id}$`));
  expect(await axeViolations(adm.page)).toEqual([]);
  await adm.page.getByLabel(uc.kinds.ban).check();
  await adm.page.getByRole("textbox", { name: uc.reason }).first().fill("Залилан хийсэн");
  await adm.page.getByRole("button", { name: uc.sanctionSubmit }).click();
  await expect(adm.page.getByTestId("user-status")).toContainText(uc.kinds.ban);
  expect(await audited("ban_user", target.id)).toBe(1);

  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
  await loginAs(page, target.email);
  await expect(page.getByText(errorMessages.SUSPENDED)).toBeVisible();
  await expect(page.getByText(/Залилан хийсэн/)).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);

  const unban = adm.page.locator("section").filter({ has: adm.page.getByRole("heading", { name: uc.unbanSection }) });
  await unban.getByRole("textbox", { name: uc.reason }).fill("Алдаатай хориг");
  await unban.getByRole("button", { name: uc.unbanSubmit }).click();
  await expect(adm.page.getByTestId("user-status")).not.toContainText(uc.kinds.ban);
  expect(await audited("unban_user", target.id)).toBe(1);
  await adm.close();
  await signIn(page, target);
});
