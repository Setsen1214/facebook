import { expect, test } from "@playwright/test";
import { growthCopy } from "@/lib/i18n/copy/growth";
import { admin } from "../rls/harness/admin";
import { field } from "./helpers/forms";
import { fakeIp, uniqueEmail } from "./helpers/users";

// T-M6-12 (AC-M6-09, spec 6.3 CSRF): a Server Action replayed from another origin is refused
// (Next's origin check, serverActions.allowedOrigins) and changes nothing; mutating route
// handlers refuse a foreign or missing Origin.
const entries = async (email: string) => (await admin().from("waitlist_entries").select("email").eq("email", email)).data ?? [];

test("a cross-origin replay of a Server Action is rejected and writes nothing", async ({ page, baseURL }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
  await page.goto("/");
  const first = uniqueEmail("csrf-ok");
  const captured = page.waitForRequest((r) => r.method() === "POST" && Boolean(r.headers()["next-action"]));
  await field(page, growthCopy.emailLabel).fill(first);
  await page.getByLabel(growthCopy.consent).check();
  await page.getByRole("button", { name: growthCopy.submit }).click();
  const req = await captured;
  await expect(page.getByText(growthCopy.success)).toBeVisible();
  expect(await entries(first)).toHaveLength(1);

  const evil = uniqueEmail("csrf-evil");
  const body = (req.postData() ?? "").replaceAll(first, evil);
  const headers = { ...req.headers(), origin: "https://evil.example", "x-forwarded-for": fakeIp() };
  const res = await page.request.post(new URL("/", baseURL).toString(), { headers, data: body, failOnStatusCode: false });
  expect(res.status()).toBeGreaterThanOrEqual(400);
  expect(await entries(evil)).toHaveLength(0);
});

test("a mutating route refuses a foreign or missing Origin", async ({ request }) => {
  for (const origin of ["https://evil.example", undefined]) {
    const res = await request.post("/api/growth/visit", {
      headers: origin ? { origin, "content-type": "application/json" } : { "content-type": "application/json" },
      data: { slug: "nope" }, failOnStatusCode: false,
    });
    expect([401, 403], String(origin)).toContain(res.status());
  }
});
