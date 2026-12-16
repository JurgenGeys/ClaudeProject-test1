import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { assertLocalSupabase } from "../src/lib/supabase/local-only";

import { expect, test } from "./support/test";
import { TEST_PASSWORD, type TestUser } from "./support/test-users";
import { mailSubjects, waitForNewestConfirmLink, waitForVerifyLink } from "./support/mailbox";
import {
  ageAuthSessions,
  authUserIdOf,
  ensureUser,
  readAuthEmails,
  removeUser,
  removeUserById,
} from "./support/users";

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
  const id = await authUserIdOf(user.email);
  try {
    await work(user);
  } finally {
    // By id: a test may have changed the Auth address of the user.
    if (id) {
      await removeUserById(id, user.email);
    } else {
      await removeUser(user.email);
    }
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

  test("a recent session can set a new password directly; other sessions can no longer refresh (residual risk)", async ({}, testInfo) => {
    await withUser(testInfo.project.name, async (user) => {
      const sessionA = await signInDirectly(user);
      const sessionB = await signInDirectly(user);

      const { error } = await sessionA.auth.updateUser({ password: "Een-nieuw-wachtwoord-2026" });
      expect(error, "a session younger than 24 hours needs no mailed code").toBeNull();

      // The new password works, the old one does not.
      await signInDirectly(user, "Een-nieuw-wachtwoord-2026");
      const old = await authClient().auth.signInWithPassword({
        email: user.email,
        password: TEST_PASSWORD,
      });
      expect(old.error).not.toBeNull();

      // What happens to the other session (B2, observed on the local Auth server): Auth itself
      // revokes the refresh token of every other session when the password changes, so B cannot
      // be renewed. The access token B already holds keeps working until it expires (an hour).
      const refreshed = await sessionB.auth.refreshSession();
      const stillThere = await sessionB.auth.getUser();
      expect({
        refreshError: refreshed.error?.code ?? null,
        getUserError: stillThere.error?.code ?? null,
      }).toEqual({ refreshError: "refresh_token_not_found", getUserError: null });
    });
  });
});

/**
 * Backdoor check (review of PR #145): changing the e-mail address through the Auth API, and then
 * asking for a recovery mail at the new address, would give a fresh session and so a new
 * password without a mailed code at the old address. Whether the address changes at once or
 * only after a confirmation depends on "Confirm email" (`enable_confirmations`) and "Secure
 * email change" (`double_confirm_changes`). The local config does not set them (the CLI default
 * applies), a real project has its own dashboard values. This pins what the LOCAL Auth server
 * does, for an old and for a recent session.
 */
test.describe("e-mail change through the Auth API", () => {
  for (const sessionAge of ["recent", "older than 24 hours"] as const) {
    test(`what happens with a ${sessionAge} session`, async ({}, testInfo) => {
      await withUser(testInfo.project.name, async (user) => {
        const random = Math.random().toString(36).slice(2, 8);
        const newEmail = `e2e-authapi-new-${testInfo.project.name}-${Date.now()}-${random}@example.com`;
        const id = (await authUserIdOf(user.email))!;
        const client = await signInDirectly(user);
        if (sessionAge !== "recent") {
          expect(await ageAuthSessions(user.email, 25)).toBeGreaterThan(0);
        }

        const { error } = await client.auth.updateUser({ email: newEmail });
        // Mails are sent while the request runs; give the mail catcher a moment.
        await new Promise((resolve) => setTimeout(resolve, 2_000));
        const state = await readAuthEmails(id);
        const observed = {
          error: error?.code ?? null,
          authAddress: state.email === newEmail ? "new" : state.email === user.email ? "old" : "?",
          pendingAddress: state.pendingEmail === newEmail ? "new" : state.pendingEmail || "none",
          mailsToOld: await mailSubjects(user.email),
          mailsToNew: await mailSubjects(newEmail),
        };

        // With the address still pending: does the confirmation link in the mail to the NEW
        // address alone change it? (Only tried when Auth is waiting for a confirmation.)
        let afterNewAddressConfirms: string | undefined;
        if (observed.pendingAddress === "new") {
          const link = await waitForVerifyLink(newEmail);
          if (link) {
            await fetch(link, { redirect: "manual" });
            const after = await readAuthEmails(id);
            afterNewAddressConfirms =
              after.email === newEmail
                ? "address changed"
                : after.pendingEmail
                  ? "still pending"
                  : "?";
          }
        }

        // Can the new address now get a session by a recovery mail ("wachtwoord vergeten") and
        // set a password, without any code from the old address? Only tried when it changed.
        let takeover: boolean | undefined;
        if (afterNewAddressConfirms === "address changed") {
          const attacker = authClient();
          const asked = await attacker.auth.resetPasswordForEmail(newEmail, {
            redirectTo: new URL("/auth/confirm", testInfo.project.use.baseURL).href,
          });
          expect(asked.error).toBeNull();
          const link = await waitForNewestConfirmLink(newEmail, 2);
          const tokenHash = link ? new URL(link).searchParams.get("token_hash") : null;
          if (tokenHash) {
            const verified = await attacker.auth.verifyOtp({
              type: "recovery",
              token_hash: tokenHash,
            });
            const result = verified.error
              ? verified.error
              : (await attacker.auth.updateUser({ password: "Een-nieuw-wachtwoord-2026" })).error;
            takeover = result === null;
          } else {
            takeover = false;
          }
        }

        // What the local Auth server does today (CLI defaults: "Confirm email" off), observed in
        // CI: the address does not change at once and both addresses get a mail, but the link in
        // the mail to the NEW address alone changes it, and a recovery mail at that address then
        // gives a session that sets a password. This is a known hole (finding M2, issue #108),
        // pinned here so a change of behaviour (or of the config, issue #67) shows up.
        expect({ ...observed, afterNewAddressConfirms, takeover }).toEqual({
          error: null,
          authAddress: "old",
          pendingAddress: "new",
          mailsToOld: ["Confirm your new email address"],
          mailsToNew: ["Confirm your new email address"],
          afterNewAddressConfirms: "address changed",
          takeover: true,
        });
      });
    });
  }
});
