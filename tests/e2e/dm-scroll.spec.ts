import { expect, test } from "@playwright/test";
import { dmCopy } from "@/lib/i18n/copy/dm";
import { admin } from "../rls/harness/admin";
import { mainUser, signIn } from "./helpers/social";

// Orchestrator fix (AC-M2-23 chat UI): when older messages load at the top, the message
// the reader was looking at stays where it was instead of jumping down a page.

// A short viewport so the first 15 messages always overflow it: otherwise the top
// sentinel is visible at once and the second page loads before the test scrolls.
test.use({ viewport: { width: 360, height: 600 } });

test("loading older messages keeps the scroll anchored", async ({ page }) => {
  const [a, b] = await Promise.all([mainUser("dsa"), mainUser("dsb")]);
  const [lo, hi] = a.id < b.id ? [a.id, b.id] : [b.id, a.id];
  const conv = await admin().from("conversations").insert({ user_lo: lo, user_hi: hi, created_by: a.id }).select("id").single();
  expect(conv.error).toBeNull();
  const start = Date.now() - 40 * 60_000;
  const rows = Array.from({ length: 30 }, (_, i) => ({
    conversation_id: conv.data!.id, sender_id: i % 2 ? a.id : b.id,
    body: `scroll msg ${String(i).padStart(2, "0")}`, created_at: new Date(start + i * 60_000).toISOString(),
  }));
  expect((await admin().from("messages").insert(rows)).error).toBeNull();

  await signIn(page, a);
  let older = 0; // page-2 requests (the API is paged by cursor)
  page.on("request", (r) => { if (/\/api\/messages.*cursor=/.test(r.url())) older++; });
  await page.goto(`/messages/${conv.data!.id}`);
  const log = page.getByRole("log", { name: dmCopy.log });
  await expect(log.getByTestId("message")).toHaveCount(15);
  const anchor = log.getByText("scroll msg 15", { exact: true });
  await expect(anchor).toBeVisible();
  // Opening the chat must not load page 2 before the reader scrolls up (the sentinel margin).
  await page.waitForTimeout(500);
  expect(older).toBe(0);

  await page.evaluate(() => window.scrollTo(0, 0));
  const topBefore = (await anchor.boundingBox())!.y;
  await expect(log.getByTestId("message")).toHaveCount(30);
  await page.waitForTimeout(300);
  const topAfter = (await anchor.boundingBox())!.y;
  expect(Math.abs(topAfter - topBefore)).toBeLessThan(40);
});
