import { expect, test } from "./support/test";

import { assertLocalSupabase } from "../src/lib/supabase/local-only";

import { readSession, sessionCookies } from "./support/session-cookies";
import { signInAs } from "./support/sign-in";
import type { TestUser } from "./support/test-users";
import {
  ageAuthSessions,
  authUserIdOf,
  countAuthSessionsOf,
  ensureUser,
  removeUser,
  removeUserById,
} from "./support/users";

/**
 * The maximum age of a session: 7 days after signing in (ADR-0008, issue #128, finding M1).
 * The moment of signing in is `auth.sessions.created_at`; like the test of the Auth API
 * (`auth-api-password.spec.ts`) this makes the session look older instead of waiting for it.
 *
 * The user of this test is its own: ageing moves every session of the user, which would sign the
 * shared test users out in the middle of other tests.
 */

const HOURS_IN_7_DAYS = 7 * 24;

/** Asks the (local) Auth server for a new access token with a refresh token, like a thief would. */
async function refreshWith(refreshToken: string): Promise<{ status: number; code?: string }> {
  assertLocalSupabase(process.env);
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
    {
      method: "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    },
  );
  const body = (await response.json()) as { error_code?: string };
  return { status: response.status, code: body.error_code };
}

test("a session older than 7 days is signed out, also at Supabase: its refresh token stops working", async ({
  page,
  context,
}, testInfo) => {
  const random = Math.random().toString(36).slice(2, 8);
  const user: TestUser = {
    email: `e2e-maxage-${testInfo.project.name}-${Date.now()}-${random}@example.com`,
    fullName: "Max Sessie",
    role: "backoffice",
  };
  await ensureUser(user);
  const id = await authUserIdOf(user.email);
  try {
    await signInAs(page, user);

    await test.step("a session just under 7 days old keeps working", async () => {
      expect(await ageAuthSessions(user.email, HOURS_IN_7_DAYS - 1)).toBeGreaterThan(0);
      await page.goto("/tasks");
      await expect(page.getByRole("heading", { level: 1, name: "Taken" })).toBeVisible();
      expect((await sessionCookies(context)).length).toBeGreaterThan(0);
    });

    // The refresh token of this browser, before the session is ended (it is what a thief would hold).
    // Nothing refreshes it before the check below: the access token lives for an hour.
    const refreshToken = (await readSession(context)).refresh_token;
    expect(typeof refreshToken).toBe("string");

    await test.step("a session just over 7 days old is sent to the login page with a neutral message", async () => {
      expect(await ageAuthSessions(user.email, 2)).toBeGreaterThan(0);
      await page.goto("/tasks");
      await expect(page).toHaveURL(/\/login\?reason=expired$/);
      await expect(page.locator("form").getByRole("status")).toHaveText(
        "Je sessie is verlopen. Meld je opnieuw aan.",
      );
      expect(await sessionCookies(context)).toEqual([]);
      await page.goto("/tasks");
      await expect(page).toHaveURL(/\/login/);
    });

    await test.step("the session is revoked at Supabase: its row is gone and the unused refresh token is refused", async () => {
      // Revoked, not merely rotated: the row of the session itself is gone ...
      expect(await countAuthSessionsOf(id!)).toBe(0);
      // ... and the refresh token was never used, so "already used" (rotation) would prove nothing.
      // Only the answers that mean "this session no longer exists" count.
      const answer = await refreshWith(refreshToken as string);
      expect(answer.status).toBeGreaterThanOrEqual(400);
      expect(["refresh_token_not_found", "session_not_found"]).toContain(answer.code);
    });

    await test.step("signing in again gives a fresh session", async () => {
      await signInAs(page, user);
      await page.goto("/tasks");
      await expect(page.getByRole("heading", { level: 1, name: "Taken" })).toBeVisible();
    });
  } finally {
    if (id) {
      await removeUserById(id, user.email);
    } else {
      await removeUser(user.email);
    }
  }
});
