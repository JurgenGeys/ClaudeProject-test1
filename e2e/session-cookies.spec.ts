import { expect, test } from "@playwright/test";

import {
  expectSecureSessionCookies,
  expireSessionLikeBefore,
  readSession,
  sessionCookies,
} from "./support/session-cookies";
import { signIn } from "./support/sign-in";
import { BACKOFFICE } from "./support/test-users";

// One sign-in per project (it counts towards the rate limit of the local Auth server), several
// checks in that session.
test("the session cookies are HttpOnly, SameSite=Lax and short-lived, and sign-out removes them", async ({
  page,
  context,
  baseURL,
}) => {
  await test.step("after signing in the cookies have the safe attributes", async () => {
    await signIn(page, BACKOFFICE);
    await expect(page).toHaveURL("/tasks");
    await expectSecureSessionCookies(context, page, baseURL!);
  });

  await test.step("navigating keeps the session and the attributes", async () => {
    await page
      .getByRole("navigation", { name: "Hoofdmenu" })
      .getByRole("link", { name: "Klanten" })
      .click();
    await expect(page).toHaveURL("/customers");
    await page.goto("/tasks");
    await expect(page.getByRole("heading", { level: 1, name: "Taken" })).toBeVisible();
    await expectSecureSessionCookies(context, page, baseURL!);
  });

  await test.step("a refresh of an expired session writes the cookies again with the safe attributes", async () => {
    // Someone who signed in before this change, with an expired access token.
    await expireSessionLikeBefore(context, baseURL!);
    expect((await readSession(context)).expires_at).toBe(1);
    expect((await sessionCookies(context)).every(({ httpOnly }) => !httpOnly)).toBe(true);

    await page.goto("/tasks");
    await expect(page.getByRole("heading", { level: 1, name: "Taken" })).toBeVisible();
    expect((await readSession(context)).expires_at).toBeGreaterThan(Date.now() / 1000);
    await expectSecureSessionCookies(context, page, baseURL!);
  });

  await test.step("signing out removes the cookies and closes the pages", async () => {
    await page.getByRole("button", { name: "Uitloggen" }).click();
    await expect(page).toHaveURL("/login");
    expect(await sessionCookies(context)).toEqual([]);
    await page.goto("/tasks");
    await expect(page).toHaveURL("/login");
  });
});
