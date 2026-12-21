import { existsSync } from "node:fs";

import { defineConfig, devices } from "@playwright/test";

// Same as playwright.config.ts: existing environment variables win over .env.local.
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}
process.env.NEXT_PUBLIC_COMPANY_NAME ||= "FrisAir Koeltechniek";
process.env.SITE_URL ||= "http://localhost:3000";

const port = 3000;
const baseURL = `http://localhost:${port}`;

// The page-load measurements on the volume data (`pnpm test:e2e:volume`, e2e/volume/). Not part of
// `pnpm test:e2e`. One worker, and one project per kind of screen: the timings must not compete
// with each other. Needs a local Supabase with the migrations; it makes the volume seed itself
// when the database is empty.
export default defineConfig({
  testDir: "./e2e/volume",
  testMatch: "**/*.volume.spec.ts",
  globalSetup: "./e2e/volume/global-setup.ts",
  globalTeardown: "./e2e/volume/global-teardown.ts",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  // A slow run may be a busy runner: one repeat. A real regression is slow every time.
  retries: process.env.CI ? 1 : 0,
  timeout: 120_000,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "off",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `pnpm build && pnpm start --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
