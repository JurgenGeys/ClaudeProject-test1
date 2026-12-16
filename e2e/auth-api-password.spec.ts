import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { assertLocalSupabase } from "../src/lib/supabase/local-only";

import { expect, test } from "./support/test";
import { TEST_PASSWORD, type TestUser } from "./support/test-users";
import { ageAuthSessions, ensureUser, removeUser } from "./support/users";

/**
 * Finding M2 (issue #108): somebody with a valid session can call the Supabase Auth API directly
 * (publishable key plus access token), without our Server Actions. These tests do that, against
 * the local Supabase only, and check that the rules of the application still hold there.
 */

function authClient(): SupabaseClient {
  assertLocalSupabase(process.env);
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

/** A user of this test only (both projects run in parallel), removed afterwards. */
async function withUser(
  projectName: string,
  work: (user: TestUser) => Promise<void>,
): Promise<void> {
  const random = Math.random().toString(36).slice(2, 8);
  const user: TestUser = {
    email: `e2e-authapi-${projectName}-${Date.now()}-${random}@example.com`,
    fullName: "Anna Api",
    role: "backoffice",
  };
  await ensureUser(user);
  try {
    await work(user);
  } finally {
    await removeUser(user.email);
  }
}

async function signInDirectly(user: TestUser, password = TEST_PASSWORD): Promise<SupabaseClient> {
  const client = authClient();
  const { error } = await client.auth.signInWithPassword({ email: user.email, password });
  expect(error, "signing in with the password of the test user").toBeNull();
  return client;
}

test.describe("password change through the Auth API", () => {
  test("refuses a password shorter than the minimum of the application", async ({}, testInfo) => {
    await withUser(testInfo.project.name, async (user) => {
      const client = await signInDirectly(user);
      const { error } = await client.auth.updateUser({ password: "1234567" });
      expect(error?.code).toBe("weak_password");
      // Still the old password.
      await signInDirectly(user);
    });
  });

  test("refuses a new password from a session older than 24 hours (needs a mailed code)", async ({}, testInfo) => {
    await withUser(testInfo.project.name, async (user) => {
      const client = await signInDirectly(user);
      expect(await ageAuthSessions(user.email, 25)).toBeGreaterThan(0);

      const { error } = await client.auth.updateUser({ password: "Een-nieuw-wachtwoord-2026" });
      expect(error?.code).toBe("reauthentication_needed");
      // The password did not change: the old one still works, the attempted one does not.
      await signInDirectly(user);
      const attempt = await authClient().auth.signInWithPassword({
        email: user.email,
        password: "Een-nieuw-wachtwoord-2026",
      });
      expect(attempt.error).not.toBeNull();
    });
  });
});
