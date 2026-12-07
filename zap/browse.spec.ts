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
 * same address, so not redirected elsewhere).
 */
async function visit(
  page: Page,
  path: string,
  { status = 200, finalPath = path }: { status?: number; finalPath?: string } = {},
): Promise<void> {
  const response = await page.goto(path);
  expect(response?.status(), `status of ${path}`).toBe(status);
  expect(new URL(page.url()).pathname, `final address of ${path}`).toBe(finalPath);
  await page.waitForLoadState("load");
}

/**
 * Opens `path` so that ZAP sees it and reports what the app answered, without judging it: for
 * addresses whose answer is not known for certain yet. Nothing was run against a local Supabase
 * to learn it, so the first CI run shows it in the log and in the test annotations.
 */
async function probe(page: Page, path: string): Promise<void> {
  const response = await page.goto(path);
  const finalPath = new URL(page.url()).pathname;
  const message = `${path}: status ${response?.status()}, final address ${finalPath}`;
  console.log(`PROBE ${message}`);
  test.info().annotations.push({ type: "probe", description: message });
  await page.waitForLoadState("load");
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

  // Signed in, an unknown address reaches the router and is a real 404 (seen in CI).
  await visit(page, "/this-page-does-not-exist", { status: 404 });
  // A task number that does not exist answers 200 on the same address instead of 404 (a "soft
  // 404", issue #114). Only reported for now; make it strict (`status: 404`) as soon as #114 is fixed.
  await probe(page, "/tasks/999999999");
});

test("technician pages", async ({ page }) => {
  await signInAs(page, TECHNICIAN, "/my-tasks");
  await visit(page, "/my-tasks");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
