import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// E2E needs `supabase start` and a server (started here unless one already runs).
// PR CI runs `--grep @smoke`; nightly runs everything. Own port so another local app on 3000
// is never mistaken for this one.
// The server is a production build (`next build && next start`): steadier and lighter than
// the Turbopack dev server, and closer to production. E2E_REUSE_BUILD=1 skips the build when
// .next/BUILD_ID exists; E2E_DEV=1 runs `next dev` instead.
const PORT = Number(process.env.E2E_PORT ?? 3100);
const BASE_URL = `http://localhost:${PORT}`;
const CI = Boolean(process.env.CI);
const DEV = process.env.E2E_DEV === "1";
const REUSE = process.env.E2E_REUSE_BUILD === "1" && existsSync(".next/BUILD_ID");
const START = REUSE ? `npx next start -p ${PORT}` : `npx next build && npx next start -p ${PORT}`;
const SERVE = DEV ? `npx next dev --port ${PORT}` : START;
const FLAG_OFF = "**/teen-flag-off.spec.ts";

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 2 : undefined,
  reporter: CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    locale: "mn-MN",
    timezoneId: "Asia/Ulaanbaatar",
  },
  // The teen_space flag is one global DB row: Main-project specs only switch it on, and the
  // flag-off spec runs last in its own project (after both others), leaving it off (default).
  projects: [
    { name: "mobile-360", testIgnore: FLAG_OFF, use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 780 } } },
    { name: "desktop-1280", testIgnore: FLAG_OFF, use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "teen-flag-off", testMatch: FLAG_OFF, dependencies: ["mobile-360", "desktop-1280"], use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 780 } } },
  ],
  webServer: {
    // Output is also teed to test-results/e2e-server.log for leak checks (tests/e2e/helpers/log-capture.ts).
    command: `mkdir -p test-results && (${SERVE}) 2>&1 | tee test-results/e2e-server.log`,
    // SITE_URL must match the E2E origin: mutating routes compare Origin with it (spec 6.3).
    // TEST_UI_KIT lets the production server show /ui-kit (localhost only, src/config/env.ts).
    // TEEN_SIGNUP_CAP: test runs keep adding teens; the cap itself is unit and RLS tested.
    // ANALYTICS_ENABLED: analytics.spec checks the script; specs stub /_vercel/insights.
    env: { SITE_URL: BASE_URL, TEST_UI_KIT: "1", TEEN_SIGNUP_CAP: "100000", ANALYTICS_ENABLED: "1" },
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: !CI,
    timeout: DEV || REUSE ? 120_000 : 360_000,
  },
});
