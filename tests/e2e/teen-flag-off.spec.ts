import { expect, test } from "@playwright/test";
import { admin } from "../rls/harness/admin";
import { authErrors } from "@/lib/i18n/copy/auth";
import { teenCopy } from "@/lib/i18n/copy/teen";
import { fillRegister, loginAs } from "./helpers/forms";
import { axeViolations, mainUser, signIn } from "./helpers/social";
import { setTeenFlag, teenUser } from "./helpers/teen";
import { birthdateForAge, fakeIp, uniqueEmail, userExists } from "./helpers/users";

// AC-M5-01, AC-M1-04 with the flag off (own project, runs after the others: the flag is one
// global row). /teen and /parent show coming-soon, ages 13-15 cannot register, and a teen
// made while the flag was on sees only the coming-soon page.
test.describe.configure({ mode: "serial" });
test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
});
// This project runs last, so it also restores the `demo_content` flag (launch fix M5) that
// demo-label.spec.ts only switches on.
test.afterAll(async () => {
  await admin().from("feature_flags").update({ enabled: false }).eq("name", "demo_content");
});

test("flag off: coming-soon everywhere in /teen and /parent, no teen signups", async ({ page }) => {
  const teen = await teenUser("tfo");
  await setTeenFlag(false);
  for (const path of ["/teen", "/teen/groups", "/parent", "/parent/accept?token=x"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL(/\/teen\/coming-soon$/);
    await expect(page.getByRole("heading", { name: teenCopy.comingSoonTitle })).toBeVisible();
  }
  expect(await axeViolations(page)).toEqual([]);

  const email = uniqueEmail("tforeg");
  await page.goto("/register");
  await fillRegister(page, email, birthdateForAge(14));
  await expect(page.getByText(authErrors.teenComingSoon)).toBeVisible();
  expect(await userExists(email)).toBe(false);

  await loginAs(page, teen.email);
  await expect(page).toHaveURL(/\/teen\/coming-soon$/);
  await page.goto("/feed");
  await expect(page).toHaveURL(/\/teen\/coming-soon$/);
});

test("flag off: a Main user also sees coming-soon for /parent", async ({ page }) => {
  await setTeenFlag(false);
  const user = await mainUser("tfom");
  await signIn(page, user);
  await page.goto("/parent");
  await expect(page).toHaveURL(/\/teen\/coming-soon$/);
});
