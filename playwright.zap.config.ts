import { existsSync } from "node:fs";

import { defineConfig } from "@playwright/test";

// Only used by the DAST workflow (.github/workflows/dast.yml), never by `pnpm test:e2e`: it opens the
// main pages of the running application (public, as backoffice user and as technician) in a browser
// whose traffic goes through OWASP ZAP (ZAP_PROXY). The app is already running (production build,
// local Supabase); this config does not start it.

// Same as playwright.config.ts: existing environment variables win over .env.local.
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

process.env.NEXT_PUBLIC_COMPANY_NAME ||= "FrisAir Koeltechniek";
process.env.SITE_URL ||= "http://localhost:3000";

const proxyServer = process.env.ZAP_PROXY;

// In CI this must go through ZAP: without the proxy the run would pass without scanning anything.
if (process.env.CI && !proxyServer) {
  throw new Error("ZAP_PROXY is not set: the browser must send its traffic through ZAP in CI.");
}

export default defineConfig({
  testDir: "./zap",
  // Creates the test users in the local Supabase (and refuses to run against a real project).
  globalSetup: "./e2e/global-setup.ts",
  forbidOnly: !!process.env.CI,
  workers: 1,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    // No traces or screenshots: they would contain the session of the test users.
    trace: "off",
    screenshot: "off",
    ...(proxyServer
      ? {
          proxy: { server: proxyServer },
          // Chromium never sends localhost through a proxy unless this is said explicitly.
          launchOptions: { args: ["--proxy-bypass-list=<-loopback>"] },
        }
      : {}),
  },
});
