// M3 scam E2E steps (AC-M3-09..14): report through the form, staff decision in the queue,
// and the public check from a signed-out browser.
import { expect, type Browser, type Page } from "@playwright/test";
import { adminScamCopy as a } from "@/lib/i18n/copy/admin-scam";
import { scamCopy as m } from "@/lib/i18n/copy/scam";
import { admin } from "../../rls/harness/admin";
import { fakeIp } from "./users";
import { photo } from "./verification";

type Report = { kind: "username" | "phone" | "profile"; subject: string; description: string };

/** Fills and sends /scam-report/new as the signed-in page user; returns the report id. */
export async function submitReport(page: Page, r: Report): Promise<string> {
  await page.goto("/scam-report/new");
  await page.getByRole("radio", { name: m.subjectKinds[r.kind] }).check();
  await page.locator("input[name=subject]").fill(r.subject);
  await page.locator("select[name=scamType]").selectOption({ label: m.types.non_delivery });
  await page.locator("textarea[name=description]").fill(r.description);
  await page.locator("input[type=file]").setInputFiles([await photo("evidence-1")]);
  await expect(page.getByRole("img").first()).toBeVisible();
  await expect(page.getByRole("button", { name: m.submit })).toBeEnabled({ timeout: 15_000 });
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: m.submit }).click();
  await expect(page.getByText(m.submitted)).toBeVisible({ timeout: 15_000 });
  const { data } = await admin().from("scam_reports").select("id").eq("description", r.description).single();
  return String(data?.id);
}

/** Staff decision on the queue card that contains `text`; the card then leaves the page. */
export async function decideInQueue(page: Page, text: string, decision: keyof typeof a, reason: string) {
  await page.goto("/admin/scam");
  const card = page.locator("article").filter({ hasText: text });
  await card.getByRole("radio", { name: a[decision] }).check();
  await card.getByLabel(a.reason).fill(reason);
  await card.getByRole("button", { name: a.submit }).click();
  await expect(page.locator("article").filter({ hasText: text })).toHaveCount(0, { timeout: 15_000 });
}

/** A signed-out browser on /scam-check. */
export async function anonChecker(browser: Browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
  await page.goto("/scam-check");
  const search = async (q: string) => {
    await page.getByLabel(m.searchLabel).fill(q);
    const res = page.waitForResponse((r) => r.url().includes("/api/scam-check"));
    await page.getByRole("button", { name: m.search }).click();
    return (await res).text();
  };
  return { page, search, close: () => context.close() };
}
