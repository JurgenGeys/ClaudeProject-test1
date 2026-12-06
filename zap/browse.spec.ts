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
 * Opens `path` and checks that it answered with `status` (any status when `null`) and was not
 * redirected elsewhere.
 */
async function visit(page: Page, path: string, status: number | null = 200): Promise<void> {
  const response = await page.goto(path);
  if (status !== null) {
    expect(response?.status(), `status of ${path}`).toBe(status);
  }
  expect(new URL(page.url()).pathname, `final address of ${path}`).toBe(path);
  await page.waitForLoadState("load");
}

async function signInAs(page: Page, user: TestUser, landing: string): Promise<void> {
  await signIn(page, user);
  await expect(page).toHaveURL(landing);
}

test("public pages", async ({ page }) => {
  await visit(page, "/login");
  await visit(page, "/forgot-password");
  // The not-found page is part of the application as well, so ZAP must see it. Its status is
  // not checked: the app answers 200 instead of 404 (a "soft 404", issue #114). Make this
  // strict again (`404`) as soon as #114 is fixed.
  await visit(page, "/this-page-does-not-exist", null);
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
});

test("technician pages", async ({ page }) => {
  await signInAs(page, TECHNICIAN, "/my-tasks");
  await visit(page, "/my-tasks");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
