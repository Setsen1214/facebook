import { expect, test } from "@playwright/test";
import { dropScamData } from "../rls/harness/scam-cleanup";
import { scamCopy as m } from "@/lib/i18n/copy/scam";
import { audited } from "./helpers/admin";
import { anonChecker, decideInQueue, submitReport } from "./helpers/scam";
import { axeViolations, mainUser, secondBrowser, signIn } from "./helpers/social";
import { reviewer } from "./helpers/verification";

// T-M3-27 (AC-M3-09, AC-M3-11..14): report by username, staff uphold with a reason and an
// audit row, public check by username and profile link with the disclaimer, the accused
// responds from the notification, the response shows publicly, staff accept, entry gone.

// Each run deletes the reports (and evidence files) it filed, so none are left in the queue.
const filed: string[] = [];
test.afterAll(() => dropScamData(filed));

test("report, uphold, public check, response and accept", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const [reporter, accused] = await Promise.all([mainUser("scr"), mainUser("sca")]);
  filed.push(reporter.id, accused.id);
  const description = `Мөнгө авсан ч бараа ирүүлээгүй ${accused.id.slice(0, 8)}`;
  await signIn(page, reporter);
  await page.goto("/scam-report/new");
  expect(await axeViolations(page)).toEqual([]);
  const id = await submitReport(page, { kind: "username", subject: accused.handle, description });

  const mod = await reviewer(browser, "moderator");
  await mod.page.goto("/admin/scam");
  await expect(mod.page.locator("article").filter({ hasText: description }).getByRole("img")).toHaveCount(1);
  expect(await axeViolations(mod.page)).toEqual([]);
  await decideInQueue(mod.page, description, "uphold", "Нотлох баримт хангалттай");
  expect(await audited("decide_scam_report", id)).toBe(1);

  const anon = await anonChecker(browser);
  await expect(anon.page.getByTestId("scam-disclaimer")).toHaveText(m.disclaimer);
  const body = await anon.search(accused.handle);
  expect(body).not.toContain(reporter.handle);
  expect(body).not.toContain(description);
  await expect(anon.page.getByTestId("scam-match")).toContainText(`@${accused.handle}`);
  expect(await axeViolations(anon.page)).toEqual([]);
  await anon.search(`https://example.mn/u/${accused.handle}`);
  await expect(anon.page.getByTestId("scam-match")).toHaveCount(1);
  await anon.search(`nobody_${accused.id.slice(0, 8)}`);
  await expect(anon.page.getByText(m.noMatch)).toBeVisible();
  await expect(anon.page.getByTestId("scam-disclaimer")).toBeVisible();

  const acc = await secondBrowser(browser, accused);
  await acc.page.goto("/notifications");
  await acc.page.locator(`a[href="/scam-check/${id}/respond"]`).first().click();
  await expect(acc.page.getByRole("heading", { name: m.respondTitle })).toBeVisible();
  const answer = `Бараагаа илгээсэн, баримт надад бий ${id.slice(0, 6)}`;
  await acc.page.getByLabel(m.respondBody).fill(answer);
  await acc.page.getByRole("button", { name: m.respondSubmit }).click();
  await expect(acc.page.getByText(m.respondDone)).toBeVisible();
  await acc.close();

  await anon.search(accused.handle);
  await expect(anon.page.getByTestId("scam-match")).toContainText(answer);
  await decideInQueue(mod.page, answer, "accept", "Худалдагч баримт өгсөн");
  await anon.search(accused.handle);
  await expect(anon.page.getByText(m.noMatch)).toBeVisible();
  await Promise.all([anon.close(), mod.close()]);
});
