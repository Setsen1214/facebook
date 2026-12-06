import { randomInt, randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { fillRegister, loginAs } from "./helpers/forms";
import { latestAuthLink } from "./helpers/inbucket";
import { capturedLogs, SERVER_LOG } from "./helpers/log-capture";
import { anonChecker } from "./helpers/scam";
import { birthdateForAge, fakeIp, uniqueEmail } from "./helpers/users";
import { existsSync, readFileSync } from "node:fs";

// T-M6-28 (AC-X-04): a real flow with distinctive personal data (register, confirm, log in,
// public phone check) leaves no email, password or phone number in the app server log, and
// no password or phone number in any local Supabase container log (Auth itself records the
// email of a sign-up, which is outside the app).
test("register, login and phone check leave no PII in logs", async ({ page, browser, baseURL }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
  const email = uniqueEmail("pii");
  const password = `Pii-${randomUUID().slice(0, 10)}-Zq7`;
  const phone = `9${randomInt(1_000_000, 9_999_999)}`;
  await page.goto("/register");
  await fillRegister(page, email, birthdateForAge(31), password);
  await expect(page).toHaveURL(/\/verify-email$/);
  await page.goto(await latestAuthLink(email, baseURL!));
  await expect(page).toHaveURL(/\/feed$/);
  await page.context().clearCookies();
  await loginAs(page, email, password);
  await expect(page).toHaveURL(/\/feed$/);
  const checker = await anonChecker(browser);
  await checker.search(phone);
  await checker.close();

  const server = existsSync(SERVER_LOG) ? readFileSync(SERVER_LOG, "utf8") : "";
  expect([email, password, phone].filter((v) => server.includes(v))).toEqual([]);
  const all = capturedLogs("15m");
  expect([password, phone].filter((v) => all.includes(v))).toEqual([]);
});
