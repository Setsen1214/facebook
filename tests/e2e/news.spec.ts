import { expect, test } from "@playwright/test";
import { t } from "@/lib/i18n/format";
import { adminOutletsCopy as a } from "@/lib/i18n/copy/admin-outlets";
import { newsCopy as m } from "@/lib/i18n/copy/news";
import { newsFormsCopy as f } from "@/lib/i18n/copy/news-forms";
import { admin } from "../rls/harness/admin";
import { audited } from "./helpers/admin";
import { axeViolations, mainUser, signIn } from "./helpers/social";
import { photo, reviewer } from "./helpers/verification";

// T-M4-22 (AC-M4-01..04, AC-M4-11): apply with a certificate, staff approve from the queue
// (audited, certificate deleted), publish with sources (javascript: refused), edit with a
// correction that shows in the history while the publish date stays.
test("apply, approve, publish, edit with a correction", async ({ page, browser }) => {
  test.setTimeout(150_000);
  const owner = await mainUser("nwo");
  const name = `Үнэн мэдээ ${owner.id.slice(0, 6)}`;
  await signIn(page, owner);
  await page.goto("/news/apply");
  expect(await axeViolations(page)).toEqual([]);
  await page.getByLabel(f.name).fill(name);
  await page.getByLabel(f.description).fill("Бид үнэн зөв, эх сурвалжтай мэдээ хүргэнэ.");
  await page.locator("input[type=file]").setInputFiles([await photo("certificate")]);
  await expect(page.getByRole("button", { name: f.applySubmit })).toBeEnabled({ timeout: 15_000 });
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: f.applySubmit }).click();
  await expect(page.getByText(f.applied)).toBeVisible({ timeout: 15_000 });
  const outlet = (await admin().from("outlets").select("id, cert_path").eq("applicant_id", owner.id).single()).data!;
  expect(outlet.cert_path).toMatch(new RegExp(`^${outlet.id}/`));

  const mod = await reviewer(browser, "moderator");
  await mod.page.goto("/admin/outlets");
  const card = mod.page.locator("article").filter({ hasText: name });
  await expect(card.getByRole("link", { name: a.certOpen })).toHaveAttribute("href", `/api/admin/outlets/${outlet.id}/cert`);
  expect(await axeViolations(mod.page)).toEqual([]);
  await card.getByRole("radio", { name: a.approve }).check();
  await card.getByRole("button", { name: a.submit }).click();
  await expect(mod.page.locator("[data-testid=outlet-queue-item]").filter({ hasText: name })).toHaveCount(0, { timeout: 15_000 });
  await mod.close();
  expect(await audited("decide_outlet", outlet.id)).toBe(1);
  const after = (await admin().from("outlets").select("status, cert_path").eq("id", outlet.id).single()).data!;
  expect(after).toEqual({ status: "approved", cert_path: null });
  expect((await admin().storage.from("outlet-docs").list(outlet.id)).data ?? []).toEqual([]);

  const title = `Шинэ сургууль нээгдлээ ${owner.id.slice(0, 6)}`;
  await page.goto("/news/write");
  expect(await axeViolations(page)).toEqual([]);
  await page.getByLabel(f.articleTitle).fill(title);
  await page.getByLabel(f.body).fill("Улаанбаатарт шинэ сургууль нээгдэж 600 сурагч хүлээн авна.");
  await page.getByLabel(t(f.sourceLabel, { n: 1 })).fill("Боловсролын яам");
  await page.getByLabel(t(f.sourceUrl, { n: 1 })).fill("javascript:alert(1)");
  await page.getByRole("button", { name: f.publish }).click();
  await expect(page.getByText(f.errors.sourceUrlInvalid)).toBeVisible();
  await page.getByLabel(t(f.sourceUrl, { n: 1 })).fill("https://example.mn/school");
  await page.getByRole("button", { name: f.publish }).click();

  await expect(page).toHaveURL(/\/news\/a\/[0-9a-f-]{36}$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByRole("link", { name: "Боловсролын яам" })).toHaveAttribute("href", "https://example.mn/school");
  await expect(page.getByText(m.approvedBadge)).toBeVisible();
  const published = await page.locator("header time").first().getAttribute("datetime");
  expect(await axeViolations(page)).toEqual([]);

  await page.getByRole("link", { name: m.edit }).click();
  await page.getByLabel(f.articleTitle).fill(`${title} (засвар)`);
  await page.getByRole("button", { name: f.saveEdit }).click();
  await expect(page.getByText(f.errors.summaryInvalid)).toBeVisible();
  await page.getByLabel(f.correctionSummary).fill("Гарчигт засвар хийв: сурагчдын тоо.");
  await page.getByRole("button", { name: f.saveEdit }).click();
  await expect(page.getByRole("heading", { name: `${title} (засвар)` })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("corrections")).toContainText("Гарчигт засвар хийв: сурагчдын тоо.");
  expect(await page.locator("header time").first().getAttribute("datetime")).toBe(published);
  expect(await axeViolations(page)).toEqual([]);
});
