import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { assertLocalSupabase } from "../src/lib/supabase/local-only";

import { expect, test } from "./support/test";
import { TEST_PASSWORD, type TestUser } from "./support/test-users";
import { mailSubjects, waitForVerifyLink } from "./support/mailbox";
import {
  ageAuthSessions,
  authUserIdOf,
  ensureUser,
  hasRecoveryBeenSent,
  readAuthEmails,
  removeUser,
  removeUserById,
  setLegacyPassword,
} from "./support/users";

/**
 * Finding M2 (issues #108 and #162): somebody with a valid session can call the Supabase Auth API directly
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
  const NEW_PASSWORD = "Een-nieuw-wachtwoord-2026";
  // Derived, so it is certainly not the password of the test user (and no extra literal to scan).
  const WRONG_PASSWORD = `${TEST_PASSWORD}-fout`;

  /** The password did not change: the old one still works, the attempted one does not. */
  async function expectPasswordUnchanged(user: TestUser): Promise<void> {
    await signInDirectly(user);
    const attempt = await authClient().auth.signInWithPassword({
      email: user.email,
      password: NEW_PASSWORD,
    });
    expect(attempt.error).not.toBeNull();
  }

  test("refuses a password of 11 characters, the minimum is 12 (ASVS 2.1.1, issue #203)", async ({}, testInfo) => {
    await withUser(testInfo.project.name, async (user) => {
      const client = await signInDirectly(user);
      const { error } = await client.auth.updateUser({
        password: "n".repeat(11),
        current_password: TEST_PASSWORD,
      });
      expect(error?.code).toBe("weak_password");
      // Still the old password.
      await signInDirectly(user);
    });
  });

  test("accepts a password of exactly 12 characters", async ({}, testInfo) => {
    await withUser(testInfo.project.name, async (user) => {
      const client = await signInDirectly(user);
      const twelve = "n".repeat(12);
      const { error } = await client.auth.updateUser({
        password: twelve,
        current_password: TEST_PASSWORD,
      });
      expect(error, "12 characters is the minimum, so it is allowed").toBeNull();
      await signInDirectly(user, twelve);
    });
  });

  test("an existing user with a shorter password can still sign in; changing it needs 12 characters", async ({}, testInfo) => {
    await withUser(testInfo.project.name, async (user) => {
      // Auth checks the length only when a password is set or changed, not when signing in.
      const legacy = "a".repeat(8);
      await setLegacyPassword(user.email, legacy);
      const client = await signInDirectly(user, legacy);

      const tooShort = await client.auth.updateUser({
        password: "n".repeat(11),
        current_password: legacy,
      });
      expect(tooShort.error?.code).toBe("weak_password");
      await signInDirectly(user, legacy);

      const twelve = "n".repeat(12);
      const changed = await client.auth.updateUser({ password: twelve, current_password: legacy });
      expect(changed.error, "a new password of 12 characters is accepted").toBeNull();
      await signInDirectly(user, twelve);
    });
  });

  test("refuses a new password from a session older than 24 hours (needs a mailed code)", async ({}, testInfo) => {
    await withUser(testInfo.project.name, async (user) => {
      const client = await signInDirectly(user);
      expect(await ageAuthSessions(user.email, 25)).toBeGreaterThan(0);

      const { error } = await client.auth.updateUser({ password: NEW_PASSWORD });
      expect(error?.code).toBe("reauthentication_needed");
      await expectPasswordUnchanged(user);
    });
  });

  // Issue #162: `require_current_password = true` in `supabase/config.toml`.
  for (const sessionAge of ["recent", "older than 24 hours"] as const) {
    test(`refuses a new password without the current password (${sessionAge} session)`, async ({}, testInfo) => {
      await withUser(testInfo.project.name, async (user) => {
        const client = await signInDirectly(user);
        if (sessionAge !== "recent") {
          expect(await ageAuthSessions(user.email, 25)).toBeGreaterThan(0);
        }

        const without = await client.auth.updateUser({ password: NEW_PASSWORD });
        expect(without.error?.code, "no current password").toBe(
          sessionAge === "recent" ? "current_password_required" : "reauthentication_needed",
        );
        const wrong = await client.auth.updateUser({
          password: NEW_PASSWORD,
          current_password: WRONG_PASSWORD,
        });
        expect(wrong.error?.code, "a wrong current password").toBe(
          sessionAge === "recent" ? "current_password_invalid" : "reauthentication_needed",
        );
        await expectPasswordUnchanged(user);
      });
    });
  }

  test("a recent session can set a new password with the current password; other sessions can no longer refresh", async ({}, testInfo) => {
    await withUser(testInfo.project.name, async (user) => {
      const sessionA = await signInDirectly(user);
      const sessionB = await signInDirectly(user);

      const { error } = await sessionA.auth.updateUser({
        password: NEW_PASSWORD,
        current_password: TEST_PASSWORD,
      });
      expect(error, "the current password is given").toBeNull();

      // The new password works, the old one does not.
      await signInDirectly(user, NEW_PASSWORD);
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

  test("a session older than 24 hours still needs the mailed code, also with the current password", async ({}, testInfo) => {
    await withUser(testInfo.project.name, async (user) => {
      const client = await signInDirectly(user);
      expect(await ageAuthSessions(user.email, 25)).toBeGreaterThan(0);
      const { error } = await client.auth.updateUser({
        password: NEW_PASSWORD,
        current_password: TEST_PASSWORD,
      });
      // "Secure password change" and "require current password" add up: both apply.
      expect(error?.code).toBe("reauthentication_needed");
      await expectPasswordUnchanged(user);
    });
  });
});

/**
 * Backdoor check (review of PR #145, decision in issue #67): changing the e-mail address through
 * the Auth API, and then asking for a recovery mail at the new address, would give a fresh
 * session and so a new password without a mailed code at the old address. "Secure email change"
 * (`double_confirm_changes = true` plus "Confirm email", `enable_confirmations = true`, in
 * `supabase/config.toml`; without the latter Auth ignores it locally) makes the change need BOTH
 * addresses. These tests fail when that setting goes off again. Local Auth server only; a real
 * project has its own dashboard value (README, step 4).
 */
test.describe("e-mail change through the Auth API", () => {
  /** Follows the confirmation link of a mail without a browser (Auth answers with a redirect). */
  async function confirmByMailTo(address: string): Promise<void> {
    const link = await waitForVerifyLink(address);
    expect(link, `the mail to ${address} has a confirmation link`).toBeDefined();
    const response = await fetch(link!, { redirect: "manual" });
    // The click itself worked (a redirect without an error), so a change that stays pending is
    // because one address is not enough, not because the link failed.
    expect(response.status).toBe(303);
    expect(response.headers.get("location") ?? "").not.toContain("error=");
  }

  async function startChange(
    user: TestUser,
    projectName: string,
    sessionAge: "recent" | "older than 24 hours",
  ) {
    const random = Math.random().toString(36).slice(2, 8);
    const newEmail = `e2e-authapi-new-${projectName}-${Date.now()}-${random}@example.com`;
    const id = (await authUserIdOf(user.email))!;
    const client = await signInDirectly(user);
    if (sessionAge !== "recent") {
      expect(await ageAuthSessions(user.email, 25)).toBeGreaterThan(0);
    }
    const { error } = await client.auth.updateUser({ email: newEmail });
    expect(error, "asking for the change itself is allowed").toBeNull();
    // Mails are sent while the request runs; give the mail catcher a moment.
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    return { id, newEmail };
  }

  async function addresses(id: string, newEmail: string, oldEmail: string) {
    const state = await readAuthEmails(id);
    return {
      authAddress: state.email === newEmail ? "new" : state.email === oldEmail ? "old" : "?",
      pendingAddress: state.pendingEmail === newEmail ? "new" : state.pendingEmail || "none",
    };
  }

  for (const sessionAge of ["recent", "older than 24 hours"] as const) {
    test(`the new address alone cannot confirm the change, so no takeover (${sessionAge} session)`, async ({}, testInfo) => {
      await withUser(testInfo.project.name, async (user) => {
        const { id, newEmail } = await startChange(user, testInfo.project.name, sessionAge);

        // Both addresses get a mail, and the address has not changed yet.
        expect({
          ...(await addresses(id, newEmail, user.email)),
          mailsToOld: await mailSubjects(user.email),
          mailsToNew: await mailSubjects(newEmail),
        }).toEqual({
          authAddress: "old",
          pendingAddress: "new",
          mailsToOld: ["Confirm your new email address"],
          mailsToNew: ["Confirm your new email address"],
        });

        // Whoever controls only the NEW address clicks its link: the change stays pending.
        await confirmByMailTo(newEmail);
        expect(await addresses(id, newEmail, user.email)).toEqual({
          authAddress: "old",
          pendingAddress: "new",
        });

        // Takeover attempt: "wachtwoord vergeten" at the new address. No account has that address,
        // so no recovery mail comes (Auth answers without an error either way).
        const attacker = authClient();
        const asked = await attacker.auth.resetPasswordForEmail(newEmail, {
          redirectTo: new URL("/auth/confirm", testInfo.project.use.baseURL).href,
        });
        expect(asked.error).toBeNull();
        await new Promise((resolve) => setTimeout(resolve, 2_000));
        expect(await mailSubjects(newEmail)).toEqual(["Confirm your new email address"]);
        expect(await hasRecoveryBeenSent(id), "Auth sent no recovery mail").toBe(false);
        // The password of the real user did not change.
        await signInDirectly(user);
      });
    });
  }

  test("the old address alone cannot confirm the change either", async ({}, testInfo) => {
    await withUser(testInfo.project.name, async (user) => {
      const { id, newEmail } = await startChange(user, testInfo.project.name, "recent");
      await confirmByMailTo(user.email);
      expect(await addresses(id, newEmail, user.email)).toEqual({
        authAddress: "old",
        pendingAddress: "new",
      });
    });
  });

  test("the address changes once BOTH addresses confirmed (documented behaviour)", async ({}, testInfo) => {
    await withUser(testInfo.project.name, async (user) => {
      const { id, newEmail } = await startChange(user, testInfo.project.name, "recent");
      await confirmByMailTo(newEmail);
      await confirmByMailTo(user.email);

      // The owner of both addresses can change it: the address is the new one, nothing is pending,
      // and the password did not change (sign in with the new address and the old password).
      expect(await addresses(id, newEmail, user.email)).toEqual({
        authAddress: "new",
        pendingAddress: "none",
      });
      await signInDirectly({ ...user, email: newEmail });
    });
  });
});
