import { defineConfig, devices } from "@playwright/test";

// E2E needs `supabase start` and a dev server (started here unless one already runs).
// PR CI runs `--grep @smoke`; nightly runs everything. Own port so another local app on 3000
// is never mistaken for this one.
const PORT = Number(process.env.E2E_PORT ?? 3100);
const BASE_URL = `http://localhost:${PORT}`;
const CI = Boolean(process.env.CI);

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
  projects: [
    { name: "mobile-360", use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 780 } } },
    { name: "desktop-1280", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    // Output is also teed to test-results/e2e-server.log for leak checks (tests/e2e/helpers/log-capture.ts).
    command: `mkdir -p test-results && npm run dev -- --port ${PORT} 2>&1 | tee test-results/e2e-server.log`,
    // SITE_URL must match the E2E origin: mutating routes compare Origin with it (spec 6.3).
    env: { SITE_URL: BASE_URL },
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: !CI,
    timeout: 120_000,
  },
});
