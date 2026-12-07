import { appendFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import { signIn } from "../e2e/support/sign-in";
import { BACKOFFICE, TECHNICIAN, type TestUser } from "../e2e/support/test-users";

/**
 * Opens the main pages of the application in a real browser. The DAST workflow starts this with
 * all traffic going through OWASP ZAP (see playwright.zap.config.ts), which checks every response
 * passively. A page that does not answer as expected fails the test, so a scan can never "pass"
 * on login redirects or error pages: the signed-in areas are only reported as scanned when the
 * browser really got them.
 */

/**
 * Opens `path` and checks that it answered with `status` and ended on `finalPath` (default: the
 * same address, so not redirected elsewhere). The path, status and final address are appended to
 * the file in ZAP_VISITED_FILE (when set); the workflow checks that ZAP saw every path.
 */
async function visit(
  page: Page,
  path: string,
  { status = 200, finalPath = path }: { status?: number; finalPath?: string } = {},
): Promise<void> {
  const response = await page.goto(path);
  const actualFinalPath = new URL(page.url()).pathname;
  if (process.env.ZAP_VISITED_FILE) {
    appendFileSync(
      process.env.ZAP_VISITED_FILE,
      `${path}\t${response?.status() ?? 0}\t${actualFinalPath}\n`,
    );
  }
  expect(response?.status(), `status of ${path}`).toBe(status);
  expect(actualFinalPath, `final address of ${path}`).toBe(finalPath);
}

async function signInAs(page: Page, user: TestUser, landing: string): Promise<void> {
  await signIn(page, user);
  await expect(page).toHaveURL(landing);
}

test("public pages", async ({ page }) => {
  await visit(page, "/login");
  await visit(page, "/forgot-password");
  // A visitor who is not signed in is sent to the login page for every unknown address (the
  // proxy does that before the router looks for the page). So no 404 here, and that is right:
  // an anonymous visitor learns nothing about which addresses exist.
  await visit(page, "/this-page-does-not-exist", { finalPath: "/login" });
});

test("backoffice pages", async ({ page }) => {
  await signInAs(page, BACKOFFICE, "/tasks");
  for (const path of [
    "/tasks",
    "/tasks/new",
    "/tasks/export",
    "/customers",
    "/customers/new",
    "/technicians",
  ]) {
    await visit(page, path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }

  // Signed in, an unknown address reaches the router and is a real 404.
  await visit(page, "/this-page-does-not-exist", { status: 404 });
  // A task number that does not exist answers 200 on the same address: a "soft 404" (issue #114).
  // This states the current behaviour. When #114 is fixed this fails: change it to `status: 404`.
  await visit(page, "/tasks/999999999", { status: 200 });
});

test("technician pages", async ({ page }) => {
  await signInAs(page, TECHNICIAN, "/my-tasks");
  await visit(page, "/my-tasks");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
