import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { errorMessages } from "@/lib/i18n/copy/errors";
import { growthCopy } from "@/lib/i18n/copy/growth";
import { admin } from "../rls/harness/admin";
import { field } from "./helpers/forms";
import { fakeIp, uniqueEmail } from "./helpers/users";

// AC-M1-21 (waitlist limit, deferred from Part A), AC-M1-23, AC-M1-24, AC-M1-25.

async function joinWaitlist(page: Page, email: string) {
  await field(page, growthCopy.emailLabel).fill(email);
  await page.getByLabel(growthCopy.consent).check();
  await page.getByRole("button", { name: growthCopy.submit }).click();
}
const entries = async (email: string) => (await admin().from("waitlist_entries").select("email, ref_source").eq("email", email)).data ?? [];

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
});

test("landing is Mongolian, accessible, and a duplicate email still succeeds once (AC-M1-23)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: growthCopy.heroTitle })).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  const email = uniqueEmail("wl");
  for (let i = 0; i < 2; i++) {
    await page.goto("/");
    await joinWaitlist(page, email);
    await expect(page.getByText(growthCopy.success)).toBeVisible();
  }
  expect(await entries(email)).toEqual([{ email, ref_source: null }]);
});

test("waitlist is limited to 5 per hour per IP (AC-M1-21)", async ({ page }) => {
  for (let i = 0; i < 6; i++) {
    await page.goto("/");
    await joinWaitlist(page, uniqueEmail(`wlrl${i}`));
    await expect(i < 5 ? page.getByText(growthCopy.success) : page.getByText(errorMessages.RATE_LIMITED)).toBeVisible();
  }
});

test("?ref of an active source sets the cookie, counts one visit per day and tags the waitlist (AC-M1-24, AC-M1-25)", async ({ page, context }) => {
  const slug = `e2e-${randomUUID().slice(0, 8)}`;
  const { data: source } = await admin().from("sources").insert({ slug, label: "E2E" }).select("id").single();
  const visits = async () => (await admin().from("source_visits").select("count").eq("source_id", source!.id)).data?.[0]?.count ?? 0;

  await page.goto(`/?ref=${slug}`);
  await expect.poll(visits).toBe(1);
  const ref = (await context.cookies()).find((c) => c.name === "ref");
  expect(ref).toMatchObject({ value: slug, httpOnly: true, sameSite: "Lax" });
  expect(ref!.expires - Date.now() / 1000).toBeGreaterThan(29 * 86400);

  await page.goto("/");
  await page.goto(`/?ref=${slug}`);
  const email = uniqueEmail("wlref");
  await joinWaitlist(page, email);
  await expect(page.getByText(growthCopy.success)).toBeVisible();
  expect(await visits()).toBe(1);
  expect(await entries(email)).toEqual([{ email, ref_source: slug }]);
});

test("an unknown or malformed ref sets no cookie (AC-M1-24)", async ({ page, context }) => {
  for (const q of ["?ref=no-such-source-x", "?ref=Bad%20Slug"]) {
    await page.goto(`/${q}`);
    expect((await context.cookies()).find((c) => c.name === "ref")).toBeUndefined();
  }
});
