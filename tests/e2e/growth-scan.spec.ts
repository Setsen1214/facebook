import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { growthCopy } from "@/lib/i18n/copy/growth";
import { statsCopy } from "@/lib/i18n/copy/stats";
import { admin } from "../rls/harness/admin";
import { field, fillRegister } from "./helpers/forms";
import { birthdateForAge, fakeIp, uniqueEmail } from "./helpers/users";

// AC-M1-28 scan flow: /?ref=<slug>, waitlist, register; the source's count on /stats goes up
// at each step. AC-M1-26: /stats is public, accessible and refreshes without a reload.
// The source starts with 2 visits so it is already one step from the min-3 rule.

const sourceCount = (page: Page, label: string) =>
  page.getByRole("listitem").filter({ hasText: label }).locator("span").nth(1);

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
});

test("scan, waitlist and register each raise the source count on /stats (AC-M1-28)", async ({ page, context }) => {
  test.setTimeout(90_000);
  const slug = `scan-${randomUUID().slice(0, 8)}`;
  const label = `Скан ${slug}`;
  await admin().from("sources").insert({ slug, label });
  for (let i = 0; i < 2; i++) await admin().rpc("record_source_visit", { p_slug: slug });

  const stats = await context.newPage();
  await stats.goto("/stats");
  await expect(stats.getByRole("heading", { level: 1, name: statsCopy.title })).toBeVisible();
  await expect(stats.getByTestId("stat-users")).toBeVisible();
  await expect(stats.getByRole("listitem").filter({ hasText: label })).toHaveCount(0);
  const axe = await new AxeBuilder({ page: stats }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  await page.goto(`/?ref=${slug}`);
  await expect(sourceCount(stats, label)).toHaveText("3", { timeout: 20_000 });

  await field(page, growthCopy.emailLabel).fill(uniqueEmail("scanwl"));
  await page.getByLabel(growthCopy.consent).check();
  await page.getByRole("button", { name: growthCopy.submit }).click();
  await expect(page.getByText(growthCopy.success)).toBeVisible();
  await expect(sourceCount(stats, label)).toHaveText("4", { timeout: 20_000 });

  await page.goto("/register");
  await fillRegister(page, uniqueEmail("scanreg"), birthdateForAge(30));
  await expect(page).toHaveURL(/\/verify-email$/);
  await expect(sourceCount(stats, label)).toHaveText("5", { timeout: 20_000 });
  await admin().from("sources").update({ active: false }).eq("slug", slug);
});

test("/api/stats is readable without a login and hides demo sources (AC-M1-26)", async ({ request }) => {
  const slug = `scandemo-${randomUUID().slice(0, 8)}`;
  await admin().from("sources").insert({ slug, label: `Demo ${slug}`, is_demo: true });
  for (let i = 0; i < 3; i++) await admin().rpc("record_source_visit", { p_slug: slug });
  const res = await request.get("/api/stats");
  expect(res.status()).toBe(200);
  const body = (await res.json()) as { ok: boolean; data: { users: number; perSource: { label: string }[] } };
  expect(body.ok).toBe(true);
  expect(typeof body.data.users).toBe("number");
  expect(body.data.perSource.some((r) => r.label.includes(slug))).toBe(false);
  await admin().from("sources").delete().eq("slug", slug);
});
