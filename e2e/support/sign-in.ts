import { expect, type Page } from "@playwright/test";

import { TEST_PASSWORD, type TestUser } from "./test-users";

/**
 * Opens the login page and waits until React has hydrated the form (the form sets
 * `data-hydrated`). A submit before that is a plain form post that React then replays, which
 * makes the result unpredictable.
 */
export async function openLoginPage(page: Page): Promise<void> {
  await page.goto("/login");
  await page.locator('form[data-hydrated="true"]:visible').waitFor();
}

/** Fills in and submits the login form. Does not wait for the result. */
export async function signIn(
  page: Page,
  user: Pick<TestUser, "email">,
  password: string = TEST_PASSWORD,
): Promise<void> {
  await openLoginPage(page);
  await page.getByLabel("E-mailadres").fill(user.email);
  await page.getByLabel("Wachtwoord", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Aanmelden" }).click();
}

/** Where somebody lands after signing in. */
const START_PAGE: Record<TestUser["role"], string> = {
  backoffice: "/tasks",
  technician: "/my-tasks",
};

/**
 * Signs in and waits until the start page of the role is open (`signIn` does not wait for the
 * result: a `goto` before the redirect can cancel the sign-in). With `path`, then goes there.
 */
export async function signInAs(
  page: Page,
  user: Pick<TestUser, "email" | "role">,
  path?: string,
): Promise<void> {
  await signIn(page, user);
  await expect(page).toHaveURL(START_PAGE[user.role]);
  if (path && path !== START_PAGE[user.role]) {
    await page.goto(path);
  }
}

/**
 * A technician who signed out is only done once G1 says so: before that the phone is still wiping,
 * and leaving the page makes the app resume the sign-out.
 */
export async function expectSignedOutPhone(page: Page): Promise<void> {
  await expect(page).toHaveURL("/login?reason=signed-out");
  await expect(page.getByRole("status").filter({ hasText: "Je bent uitgelogd." })).toBeVisible();
}
