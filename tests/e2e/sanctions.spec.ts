import { expect, test, type Page } from "@playwright/test";
import { authFields } from "@/lib/i18n/copy/auth";
import { errorMessages } from "@/lib/i18n/copy/errors";
import { settingsCopy } from "@/lib/i18n/copy/settings";
import { admin } from "../rls/harness/admin";
import { loginAs } from "./helpers/forms";
import { createUser, E2E_PASSWORD, fakeIp } from "./helpers/users";

// Orchestrator decision 3 (AC-M1-20a): a suspend or ban ends every session, also the
// restricted session of a deletion-pending account, and blocks the next login.

const sanction = (userId: string, kind: "ban" | "suspend") =>
  admin().from("user_sanctions").insert({
    user_id: userId,
    kind,
    reason: "e2e",
    ends_at: kind === "suspend" ? new Date(Date.now() + 86_400_000).toISOString() : null,
  });

async function expectBlockedLogin(page: Page, email: string) {
  await loginAs(page, email);
  await expect(page.getByText(errorMessages.SUSPENDED)).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
}

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
});

test("a suspension ends an open session and blocks the next login", async ({ page }) => {
  const user = await createUser("susp");
  await loginAs(page, user.email);
  await expect(page).toHaveURL(/\/feed$/);
  expect((await sanction(user.id, "suspend")).error).toBeNull();
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/login$/);
  await expectBlockedLogin(page, user.email);
});

test("a ban on a deletion-pending account ends its restricted session", async ({ page }) => {
  const user = await createUser("bandel");
  await loginAs(page, user.email);
  await expect(page).toHaveURL(/\/feed$/);
  await page.goto("/settings");
  const s = page.locator("section").filter({ has: page.getByRole("heading", { name: settingsCopy.deleteSection, exact: true }) });
  await s.getByRole("textbox", { name: authFields.currentPassword, exact: true }).fill(E2E_PASSWORD);
  await s.getByLabel(settingsCopy.deleteConfirm).check();
  await s.getByRole("button", { name: settingsCopy.deleteSubmit }).click();
  await expect(page).toHaveURL(/\/settings\/deletion$/);

  expect((await sanction(user.id, "ban")).error).toBeNull();
  await page.goto("/settings/deletion");
  await expect(page).toHaveURL(/\/login$/);
  await expectBlockedLogin(page, user.email);
});
