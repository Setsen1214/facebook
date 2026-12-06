import { expect, test } from "@playwright/test";

// T-M6-11 (AC-M6-10, spec 6.3 Headers): HTML responses carry a nonce CSP, nosniff, the
// referrer policy and no framing; Next's scripts carry the nonce, so pages run without CSP
// violations.
for (const path of ["/", "/login", "/stats", "/no-such-page"]) {
  test(`security headers on ${path}`, async ({ page }) => {
    // Vercel serves the analytics script in production; locally it is a 404 (stubbed here).
    await page.route("**/_vercel/insights/script.js", (r) => r.fulfill({ contentType: "application/javascript", body: "" }));
    const violations: string[] = [];
    page.on("console", (m) => {
      if (/Content Security Policy|Refused to (execute|load)/i.test(m.text())) violations.push(m.text());
    });
    const res = await page.goto(path);
    const h = res!.headers();
    const csp = h["content-security-policy"] ?? "";
    const nonce = /'nonce-([^']+)'/.exec(csp)?.[1];
    expect(nonce).toBeTruthy();
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-powered-by"]).toBeUndefined();
    const inline = await page.locator("script:not([src])").evaluateAll((els) => els.map((e) => (e as HTMLScriptElement).nonce));
    expect(inline.every((n) => n === nonce)).toBe(true);
    await page.waitForLoadState("load"); // /stats polls, so the network never goes idle
    await page.waitForTimeout(500);
    expect(violations).toEqual([]);
  });
}

test("each request gets a new nonce", async ({ request }) => {
  const a = (await request.get("/login")).headers()["content-security-policy"];
  const b = (await request.get("/login")).headers()["content-security-policy"];
  expect(a).not.toBe(b);
});
