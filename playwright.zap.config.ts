import { existsSync } from "node:fs";

import { defineConfig } from "@playwright/test";

// Only used by the DAST workflow (.github/workflows/dast.yml), never by `pnpm test:e2e`: it signs in
// the two kinds of users once and writes their session cookies to a file for the OWASP ZAP scan.
// The app is already running (production build, local Supabase); this config does not start it.

// Same as playwright.config.ts: existing environment variables win over .env.local.
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

process.env.NEXT_PUBLIC_COMPANY_NAME ||= "FrisAir Koeltechniek";
process.env.SITE_URL ||= "http://localhost:3000";

export default defineConfig({
  testDir: "./zap",
  // Creates the test users in the local Supabase (and refuses to run against a real project).
  globalSetup: "./e2e/global-setup.ts",
  workers: 1,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    // The cookies are the output of this run: no traces or screenshots that could contain them.
    trace: "off",
    screenshot: "off",
  },
});
