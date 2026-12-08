import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { common } from "@/lib/i18n/copy/common";
import { ui } from "@/lib/i18n/copy/ui";

const k = ui.kit;

test.describe("UI kit smoke (AC-M0-11)", { tag: "@smoke" }, () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/ui-kit");
    await expect(page.getByRole("heading", { level: 1, name: k.title })).toBeVisible();
  });

  test("has no axe violations (WCAG 2.1 A/AA)", async ({ page }) => {
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test("shows a visible focus ring on keyboard focus", async ({ page }) => {
    const button = page.getByRole("button", { name: k.primary, exact: true });
    await button.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    const shadow = await button.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(shadow).not.toBe("none");
  });

  test("buttons are at least 44 px", async ({ page }) => {
    for (const button of await page.locator("main button:visible").all()) {
      const box = await button.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    }
  });

  test("inputs have bound labels and announced errors", async ({ page }) => {
    await expect(page.getByLabel(k.nameLabel)).toHaveAttribute("aria-describedby", /hint/);
    const email = page.getByLabel(k.emailLabel);
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText(k.emailError)).toHaveAttribute("aria-live", "polite");
  });

  test("modal opens, traps Escape and closes", async ({ page }) => {
    await page.getByRole("button", { name: k.openModal }).click();
    const dialog = page.getByRole("dialog", { name: k.modalTitle });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.getByRole("button", { name: k.openModal }).click();
    await dialog.getByRole("button", { name: common.close }).click();
    await expect(dialog).toBeHidden();
  });

  test("toast is announced and dismissible", async ({ page }) => {
    await page.getByRole("button", { name: k.showToast }).click();
    const toast = page.getByRole("status").filter({ hasText: k.toastSaved });
    await expect(toast).toBeVisible();
    await toast.getByRole("button", { name: ui.dismiss }).click();
    await expect(toast).toBeHidden();
  });

  test("offline banner appears when the network drops", async ({ page, context }) => {
    await context.setOffline(true);
    await expect(page.getByText(common.offline)).toBeVisible();
    await context.setOffline(false);
    await expect(page.getByText(common.offline)).toBeHidden();
  });
});
