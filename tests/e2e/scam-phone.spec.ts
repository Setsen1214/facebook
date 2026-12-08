import { expect, test } from "@playwright/test";
import { dropScamData } from "../rls/harness/scam-cleanup";
import { scamCopy as m } from "@/lib/i18n/copy/scam";
import { anonChecker, decideInQueue, submitReport } from "./helpers/scam";
import { mainUser, signIn } from "./helpers/social";
import { reviewer } from "./helpers/verification";

// T-M3-27 (AC-M3-10, AC-M3-11): a report by phone is matched by the public check through
// the HMAC; the plain number never appears in the queue, the results or the API response.

// Each run deletes the reports (and evidence files) it filed, so none are left in the queue.
const filed: string[] = [];
test.afterAll(() => dropScamData(filed));

test("phone reports match by HMAC and the number is never shown or returned", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const reporter = await mainUser("scp");
  filed.push(reporter.id);
  const digits = `8${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  const typed = `+976 ${digits.slice(0, 4)}-${digits.slice(4)}`;
  const description = `Утсаар залилсан хүн ${reporter.id.slice(0, 8)}`;
  await signIn(page, reporter);
  await submitReport(page, { kind: "phone", subject: typed, description });

  const mod = await reviewer(browser, "moderator");
  await mod.page.goto("/admin/scam");
  const card = mod.page.locator("article").filter({ hasText: description });
  await expect(card).toBeVisible();
  for (const v of [digits, typed]) expect(await mod.page.content()).not.toContain(v);
  await decideInQueue(mod.page, description, "uphold", "Олон гомдол ирсэн");
  await mod.close();

  const anon = await anonChecker(browser);
  const body = await anon.search(digits);
  await expect(anon.page.getByTestId("scam-match")).toContainText(m.subjectKinds.phone);
  expect(body).not.toContain(digits);
  expect(await anon.page.locator("main").innerText()).not.toContain(digits);
  await anon.search(`${digits.slice(0, 4)} ${digits.slice(4)}`);
  await expect(anon.page.getByTestId("scam-match")).toHaveCount(1);
  await anon.close();
});
