// M2 E2E fixtures: verified Main users signed in on a page, seeded posts, follows.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Browser, type Page } from "@playwright/test";
import { admin } from "../../rls/harness/admin";
import { markVerified } from "../../rls/harness/users";
import { loginAs } from "./forms";
import { createUser, fakeIp } from "./users";

export type E2eUser = { id: string; email: string; handle: string };

/** A Main adult (verified by default) with its handle. */
export async function mainUser(tag: string, verified = true): Promise<E2eUser> {
  const user = await createUser(tag);
  if (verified) await markVerified(user.id);
  const { data } = await admin().from("profiles").select("handle").eq("id", user.id).single();
  return { ...user, handle: String(data?.handle) };
}

/** Signs `user` in on `page` (own fake IP, so IP limits do not leak between tests). */
export async function signIn(page: Page, user: E2eUser) {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
  await loginAs(page, user.email);
  await expect(page).toHaveURL(/\/feed$/);
  await page.waitForLoadState("networkidle");
}

/** A second, independent browser with `user` signed in. */
export async function secondBrowser(browser: Browser, user: E2eUser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await signIn(page, user);
  return { page, close: () => context.close() };
}

/** Service-role posts with increasing created_at (newest last in `bodies`). */
export async function seedPosts(authorId: string, bodies: string[], start = Date.now() - bodies.length * 60_000) {
  const rows = bodies.map((body, i) => ({ author_id: authorId, body, created_at: new Date(start + i * 60_000).toISOString() }));
  const { error } = await admin().from("posts").insert(rows);
  if (error) throw new Error(`seed posts failed: ${error.message}`);
}

export async function seedFollow(followerId: string, followeeId: string) {
  const { error } = await admin().from("follows").insert({ follower_id: followerId, followee_id: followeeId });
  if (error) throw new Error(`seed follow failed: ${error.message}`);
}

/** WCAG 2.1 AA axe violations on the current page (empty when clean). */
export async function axeViolations(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}
