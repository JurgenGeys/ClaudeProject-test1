import { chromium } from "@playwright/test";

import { PROBLEM } from "./problem";
import { signIn } from "./sign-in";
import { BACKOFFICE } from "./test-users";

/**
 * Walks through the first requests of a run once, before the first test: signing in, the task list
 * and the new-task form with an empty submit (which only validates). The tests run against a
 * production build that loads each route and each Server Action when it is first used, and opens
 * its first connections then. Without this the first test of every worker pays for that on a slow
 * runner: in the first test after the start, the answer of a submit stayed out for more than the
 * 5 seconds that an assertion waits (issue #75). Nothing is saved: the form is empty.
 *
 * Fails the run when the application does not answer as expected: the tests could not pass then.
 */
export async function warmUpApplication(baseURL: string): Promise<void> {
  const browser = await chromium.launch();
  try {
    // Global setup runs outside any test, so there is no `browser` or `page` fixture with a default
    // context to use: this context has to be made by hand. The ESLint rule of PR #154 that forbids
    // `browser.newContext` in e2e must therefore leave this file (and `global-setup.ts`) out.
    const context = await browser.newContext({ baseURL });
    const page = await context.newPage();
    // A cold start can take longer than the default of a test action; this is not a test.
    page.setDefaultTimeout(60_000);

    await signIn(page, BACKOFFICE);
    await page.waitForURL("**/tasks");

    await page.goto("/tasks/new");
    await page.locator('form[data-hydrated="true"]:visible').waitFor();
    await page.getByRole("button", { name: "Taak bewaren" }).click();
    await page.locator(PROBLEM).filter({ hasText: "De taak is niet bewaard" }).waitFor();
  } finally {
    await browser.close();
  }
}
