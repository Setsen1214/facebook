import { expect, test, type Page } from "@playwright/test";
import { dmCopy } from "@/lib/i18n/copy/dm";
import { profileCopy } from "@/lib/i18n/copy/profile";
import { reportsCopy } from "@/lib/i18n/copy/reports";
import { admin } from "../rls/harness/admin";
import { photo } from "./helpers/verification";
import { axeViolations, mainUser, secondBrowser, signIn } from "./helpers/social";

// AC-M2-23, AC-M2-25, AC-M2-25a, AC-M2-26: realtime delivery under 3 s in a second
// browser, image message, "seen", report with snapshot, block disables the composer.

const box = (page: Page) => page.getByRole("textbox", { name: dmCopy.composerPlaceholder });
const log = (page: Page) => page.getByRole("log", { name: dmCopy.log });

async function send(page: Page, text: string) {
  await box(page).fill(text);
  await page.getByRole("button", { name: dmCopy.send, exact: true }).click();
}

test("two browsers chat live: text, image, seen, report, block", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const [a, b] = await Promise.all([mainUser("dma"), mainUser("dmb")]);
  await signIn(page, a);
  await page.goto(`/u/${b.handle}`);
  await page.getByRole("button", { name: profileCopy.message }).click();
  await expect(page).toHaveURL(/\/messages\/[0-9a-f-]{36}$/);
  const chatUrl = page.url();
  await expect(page.getByText(dmCopy.emptyChat)).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);

  const peer = await secondBrowser(browser, b);
  await peer.page.goto(chatUrl);
  await expect(peer.page.getByText(dmCopy.emptyChat)).toBeVisible();
  await peer.page.waitForTimeout(1500);

  await send(page, "сайн уу <b>бат</b>");
  await expect(log(peer.page).getByText("сайн уу <b>бат</b>")).toBeVisible({ timeout: 3000 });
  await expect(page.getByTestId("seen-mark")).toBeVisible({ timeout: 3000 });

  await page.getByLabel(dmCopy.attachImage).setInputFiles(await photo("dm.png"));
  await page.getByRole("button", { name: dmCopy.send, exact: true }).click();
  await expect(log(peer.page).getByRole("img", { name: dmCopy.imageAlt })).toBeVisible({ timeout: 5000 });

  await send(peer.page, "хариу");
  await expect(log(page).getByText("хариу")).toBeVisible({ timeout: 3000 });

  await page.getByRole("button", { name: dmCopy.menu }).click();
  await page.getByRole("menuitem", { name: dmCopy.report }).click();
  const dialog = page.getByRole("dialog", { name: reportsCopy.title });
  await dialog.getByLabel(reportsCopy.reasons.harassment).check();
  await dialog.getByRole("button", { name: reportsCopy.submit }).click();
  await expect(page.getByText(reportsCopy.sent)).toBeVisible();
  await page.keyboard.press("Escape");
  const { data: reports } = await admin().from("reports").select("target_type, snapshot").eq("reporter_id", a.id);
  expect(reports?.[0]?.target_type).toBe("message");
  expect((reports?.[0]?.snapshot as unknown[]).length).toBe(3);

  await peer.page.getByRole("button", { name: dmCopy.menu }).click();
  await peer.page.getByRole("menuitem", { name: dmCopy.block }).click();
  await expect(box(peer.page)).toBeDisabled();
  await expect(peer.page.getByTestId("chat-notice")).toContainText(dmCopy.blockedState);
  await page.reload();
  await expect(box(page)).toBeDisabled();
  await expect(log(page).getByTestId("message")).toHaveCount(0);
  await peer.close();
});

test("an unverified user cannot open a DM", async ({ page }) => {
  const [a, b] = await Promise.all([mainUser("dmu", false), mainUser("dmv")]);
  await signIn(page, a);
  await page.goto(`/u/${b.handle}`);
  await page.getByRole("button", { name: profileCopy.message }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/u\//);
});
