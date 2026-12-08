import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { verificationCopy as t } from "@/lib/i18n/copy/verification";
import { reviewCopy as r } from "@/lib/i18n/copy/verification-admin";
import { admin } from "../rls/harness/admin";
import { leaksInLogs } from "./helpers/log-capture";
import { approve, pendingRequestId, randomRegister, reviewer, signedInUser, submitId } from "./helpers/verification";

// AC-M1-30, AC-M1-31, AC-M1-33, AC-M1-34, AC-M1-38, AC-M1-43: upload, queue, approve, own request.

test("a user uploads, a moderator approves; images are deleted and views audited", async ({ page, browser }) => {
  const user = await signedInUser(page, "ver-ok");
  await page.goto("/verify");
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await submitId(page);
  const rid = await pendingRequestId(user.id);

  const mod = await reviewer(browser);
  await mod.page.goto("/admin/verification");
  await expect(mod.page.getByRole("link", { name: r.open }).first()).toBeVisible();
  const number = randomRegister();
  await approve(mod.page, rid, `${number.slice(0, 2).toLowerCase()} ${number.slice(2, 6)}-${number.slice(6)}`);
  await expect(mod.page).toHaveURL(/\/admin\/verification$/);
  await mod.close();

  await page.reload();
  await expect(page.getByRole("heading", { name: t.approvedTitle })).toBeVisible();
  await expect(page.getByRole("img", { name: t.badge })).toBeVisible();
  const { data: files } = await admin().storage.from("id-docs").list(`${user.id}/${rid}`);
  expect(files ?? []).toHaveLength(0);
  const views = await admin().from("admin_audit_log").select("id").eq("action", "view_id_images").eq("target_id", rid);
  expect((views.data ?? []).length).toBeGreaterThan(0);
  const req = await admin().from("verification_requests").select("front_path, selfie_path, images_purged_at").eq("id", rid).single();
  expect(req.data).toMatchObject({ front_path: null, selfie_path: null });
  expect(req.data?.images_purged_at).not.toBeNull();
  expect(leaksInLogs(number, "30m")).toEqual([]);
});

test("a file with an image name but text bytes is refused (AC-M1-31)", async ({ page }) => {
  await signedInUser(page, "ver-fake");
  await page.goto("/verify");
  await page.getByLabel(t.consentLabel).check();
  await page.getByRole("button", { name: t.continue }).click();
  await page.getByLabel(t.frontLabel).setInputFiles({ name: "id.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not an image") });
  await expect(page.getByText(t.fileNotImage)).toBeVisible();
});

test("a reviewer cannot open the images of, or decide, their own request (AC-M1-38)", async ({ browser }) => {
  const mod = await reviewer(browser);
  const db = admin();
  await db.from("consents").insert({ user_id: mod.staff.id, kind: "id_verification", version: "e2e" });
  const { data } = await db.from("verification_requests").insert({ user_id: mod.staff.id }).select("id").single();
  const rid = data!.id;
  await db.from("verification_requests").update({ submitted_at: new Date().toISOString() }).eq("id", rid);
  await mod.page.goto(`/admin/verification/${rid}`);
  await expect(mod.page.getByText(r.ownRequest)).toBeVisible();
  await expect(mod.page.getByRole("button", { name: r.submitDecision })).toHaveCount(0);
  expect((await mod.page.request.get(`/api/admin/verification/${rid}/images`)).status()).toBe(403);
  await db.from("verification_requests").delete().eq("id", rid);
  await mod.close();
});

test("a normal user gets 403 from the images API", async ({ page }) => {
  await signedInUser(page, "ver-nostaff");
  const res = await page.request.get("/api/admin/verification/22222222-2222-4222-8222-222222222222/images");
  expect(res.status()).toBe(403);
});
