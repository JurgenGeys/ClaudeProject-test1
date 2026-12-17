"use server";

import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { getDb } from "@/db/client";
import { profiles } from "@/db/schema";
import { tryRecordAuditEvent, tryRecordLoginBlocked } from "@/lib/audit";
import {
  beginLoginAttempt,
  clearLoginAttempts,
  getClientIp,
  noteFailedLogin,
  releaseLoginAttempt,
  type LoginAttempt,
} from "@/lib/auth/attempt-limiter";
import { normalizeAttemptEmail } from "@/lib/auth/attempt-rules";
import { homePathForRole } from "@/lib/auth/routes";
import { LOGIN_MESSAGES } from "@/lib/auth/messages";
import { createSupabaseCredentialsClient } from "@/lib/supabase/credentials";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validation/login";

export type LoginFieldErrors = { email?: string; password?: string };

/** What the login form shows after a failed attempt. A successful login redirects instead. */
export type LoginState = {
  /** Echoed back so the e-mail field keeps its value (the password is never sent back). */
  email: string;
  fieldErrors: LoginFieldErrors;
  formError?: string;
} | null;

function errorKind(error: unknown): string {
  return error instanceof Error ? error.name : typeof error;
}

/**
 * Ends the session that `signInWithPassword` created at the Auth server but that was never given
 * to the browser. Best effort: this runs on a failure path that already shows a message, and a
 * session that stays behind is never in a cookie, so it can only expire.
 */
async function discardVerifiedSession(verifier: {
  auth: { signOut(options: { scope: "local" }): PromiseLike<unknown> };
}): Promise<void> {
  try {
    await verifier.auth.signOut({ scope: "local" });
  } catch (error) {
    console.error("Ending an unused sign-in session failed:", errorKind(error));
  }
}

function failure(email: string, formError: string): LoginState {
  return { email, fieldErrors: {}, formError };
}

/**
 * Signs in with e-mail and password (design G1). Order of the checks:
 * 1. Zod validation on the server, even though the form validates too.
 * 2. The limit of ADR-0005 (`attempt-limiter.ts`): too many failed attempts for this account,
 *    for this account from this IP address, or from this IP address give "Te veel pogingen" and
 *    Supabase is not called at all, not even for the right password. The message is the same for
 *    an address that does not exist: unknown addresses are counted and blocked like known ones.
 * 3. Supabase Auth checks the credentials. A wrong e-mail address, a wrong password and a
 *    blocked account (`user_banned`) all give the same message, and count as a failed attempt.
 * 4. The profile must exist and be active; otherwise the session is ended again and the
 *    same message is shown (also a failed attempt). Until this point no cookie has been written.
 * 5. The session is written to the cookies and the failed attempts of this account from this IP
 *    address are forgotten.
 * 6. Redirect to the start page of the role.
 *
 * On every path after a right password that does not end in a login (inactive profile, a failing
 * profile query, a session that cannot be stored) the session at the Auth server is ended again.
 *
 * A technical problem or a limit of Supabase itself says nothing about the password, so such an
 * attempt is not counted.
 */
export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const raw = {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: LoginFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if ((field === "email" || field === "password") && !fieldErrors[field]) {
        fieldErrors[field] = issue.message;
      }
    }
    return { email: raw.email, fieldErrors };
  }
  const { email, password } = parsed.data;

  // Something that is not an e-mail address cannot be an account: same message as for a wrong
  // password, nothing is stored (ADR-0005: only valid addresses are kept) and Supabase is not asked.
  const counterEmail = normalizeAttemptEmail(email);
  if (!counterEmail) {
    return failure(email, LOGIN_MESSAGES.invalidCredentials);
  }

  // `redirect()` throws, so it must stay outside the try/catch below.
  let destination: string;
  let attempt: LoginAttempt | undefined;
  // Set once the password was right and the session of the verifier exists at the Auth server,
  // cleared once that session has been written to the cookies (it is then the user's session
  // and must not be ended).
  let verifier: ReturnType<typeof createSupabaseCredentialsClient> | undefined;
  let orphanSession = false;
  try {
    const begun = await beginLoginAttempt(counterEmail, await getClientIp());
    if (!begun.allowed) {
      // Once per block, never throws, and not a word about the address (ADR-0007).
      await tryRecordLoginBlocked(getDb(), begun.blocks);
      return failure(email, LOGIN_MESSAGES.tooManyAttempts);
    }
    attempt = begun.attempt;

    // Check the password and the profile with a client that keeps nothing, so a refused
    // login leaves the cookies alone (see `createSupabaseCredentialsClient`).
    verifier = createSupabaseCredentialsClient();
    const { data, error } = await verifier.auth.signInWithPassword({ email, password });
    orphanSession = Boolean(data?.session);

    if (error || !data.user || !data.session) {
      // A blocked account (`user_banned`) gets the same message as a wrong password: the login
      // screen never reveals whether an account exists or is disabled (decision Jurgen, 24/11/2026).
      if (error?.code === "over_request_rate_limit" || error?.status === 429) {
        await releaseLoginAttempt(attempt);
        return failure(email, LOGIN_MESSAGES.tooManyAttempts);
      }
      if (error && (isAuthRetryableFetchError(error) || (error.status ?? 0) >= 500)) {
        await releaseLoginAttempt(attempt);
        return failure(email, LOGIN_MESSAGES.technicalProblem);
      }
      noteFailedLogin();
      // No profile is looked up for the log: that would be one more query for an address that
      // exists, and so a difference in time (ADR-0007). No address, no IP address either.
      await tryRecordAuditEvent(getDb(), {
        action: "login_failed",
        outcome: "refused",
        details: { reason: "invalid_credentials" },
      });
      return failure(email, LOGIN_MESSAGES.invalidCredentials);
    }

    const profile = await getDb().query.profiles.findFirst({
      where: eq(profiles.id, data.user.id),
    });
    if (!profile || !profile.isActive || profile.invitePending) {
      // The password was right but the account may not be used (deactivated, or an invited
      // user whose password is not chosen through the invitation yet): end the session that
      // was just created and give the same message as for a wrong password. "Je account is
      // uitgeschakeld" is only shown to someone who was already signed in (`/auth/inactive`).
      await verifier.auth.signOut({ scope: "local" });
      orphanSession = false;
      noteFailedLogin();
      // The log tells a disabled account (right password) from a wrong password; the visitor does not see it.
      await tryRecordAuditEvent(
        getDb(),
        profile && !profile.isActive
          ? {
              action: "login_refused_inactive",
              outcome: "refused",
              actorId: profile.id,
              objectId: profile.id,
            }
          : {
              action: "login_failed",
              outcome: "refused",
              details: { reason: "invalid_credentials" },
            },
      );
      return failure(email, LOGIN_MESSAGES.invalidCredentials);
    }

    // Allowed: now the session goes into the cookies.
    const supabase = await createSupabaseServerClient();
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
    if (sessionError) {
      await discardVerifiedSession(verifier);
      orphanSession = false;
      await releaseLoginAttempt(attempt);
      return failure(email, LOGIN_MESSAGES.technicalProblem);
    }
    orphanSession = false;
    // Best effort: the user is signed in, a row that stays only counts until it expires.
    await clearLoginAttempts(attempt).catch((error: unknown) => {
      console.error("Clearing sign-in attempts failed:", errorKind(error));
    });
    await tryRecordAuditEvent(getDb(), {
      action: "login_succeeded",
      outcome: "success",
      actorId: profile.id,
      objectId: profile.id,
      details: { role: profile.role },
    });
    destination = homePathForRole(profile.role);
  } catch (error) {
    // Only the type of the error: the message could contain the e-mail address or password.
    console.error("Login failed unexpectedly:", errorKind(error));
    // The password was right but something broke before the session reached the cookies (the
    // profile query, `setSession`): do not leave a session behind at the Auth server (issue #38).
    if (verifier && orphanSession) {
      await discardVerifiedSession(verifier);
    }
    if (attempt) {
      // An unexpected error says nothing about the password: do not count it.
      await releaseLoginAttempt(attempt).catch(() => undefined);
    }
    return failure(email, LOGIN_MESSAGES.technicalProblem);
  }

  redirect(destination);
}
