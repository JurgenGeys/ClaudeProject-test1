import type { UserRole } from "@/db/schema";

/** Where each role lands after signing in (design chapter 2: T1 and B1). */
const HOME_PATHS: Record<UserRole, string> = {
  technician: "/my-tasks",
  backoffice: "/tasks",
};

export const LOGIN_PATH = "/login";

/**
 * Route handler that signs out a user whose account was deactivated while they were
 * signed in, and then sends them to the login page with the matching message.
 */
export const INACTIVE_PATH = "/auth/inactive";

/** Query parameter on `/login` that explains why the user was sent back. */
export const LOGIN_REASON_DISABLED = "disabled";

/** Value of `?reason=` on `/login`: the session was older than the maximum (ADR-0008). */
export const LOGIN_REASON_SESSION_EXPIRED = "expired";

/**
 * Route handler that ends a session that is older than the maximum duration (7 days), also at
 * Supabase, and shows the login page with "Je sessie is verlopen" (like `/auth/inactive`).
 */
export const SESSION_EXPIRED_PATH = "/auth/session-expired";

/** Value of `?reason=` on `/login`: a technician signed out on the phone (design offline 5.9). */
export const LOGIN_REASON_SIGNED_OUT = "signed-out";
export const LOGIN_SIGNED_OUT_PATH = `${LOGIN_PATH}?reason=${LOGIN_REASON_SIGNED_OUT}`;

/**
 * Route handler that completes a sign-out from the phone (design offline 8.5). It only acts with
 * the marker cookie, and it is the only address the proxy lets through while that cookie is there.
 */
export const FINISH_SIGN_OUT_PATH = "/auth/finish-sign-out";

/** Query of the one extra attempt when the marker cookie survived the route (no endless loop). */
export const FINISH_SIGN_OUT_RETRY_PARAM = "retry";
export const FINISH_SIGN_OUT_RETRY_VALUE = "1";

/**
 * Query marker that `/auth/clear-session` puts on its redirect to the login page: "the session
 * cookies were just removed once". The login page then never sends the visitor back to
 * `/auth/clear-session`, so the two cannot send each other round in circles when a cookie
 * survives the removal (issue #39: `cookies().delete(name)` only removes a cookie without a
 * different `domain`, and the Supabase cookies have none today, see `sessionCookieOptions`).
 */
export const LOGIN_CLEARED_PARAM = "cleared";
/** The only value of the marker that counts: anything else (`0`, `true`, a list) does not skip the clearing. */
export const LOGIN_CLEARED_VALUE = "1";
export const LOGIN_AFTER_CLEARING_PATH = `${LOGIN_PATH}?${LOGIN_CLEARED_PARAM}=${LOGIN_CLEARED_VALUE}`;

export const CLEAR_SESSION_PATH = "/auth/clear-session";

/**
 * Page that the link in the invitation mail and in the "wachtwoord vergeten" mail points to
 * (`?token_hash=…&type=invite|recovery`). It only shows a button; pressing it checks the token
 * (`confirmLink`) and sends the visitor on to "set password" (design chapter 6).
 */
export const CONFIRM_PATH = "/auth/confirm";

/** G2: choose a password. The only page an invited user may use before the password is set. */
export const SET_PASSWORD_PATH = "/set-password";

/** Query value of `?mode=` on G2 for the invitation. */
export const SET_PASSWORD_MODE_INVITE = "invite";

/** Query value of `?mode=` on G2 after "wachtwoord vergeten" (BT-06b). */
export const SET_PASSWORD_MODE_RESET = "reset";

/** G3: ask for a link to choose a new password. Public. */
export const FORGOT_PASSWORD_PATH = "/forgot-password";

/** Query value of `?error=` on G2: the link is invalid, expired or already used. */
export const SET_PASSWORD_ERROR_LINK = "link";

/** Query value of `?error=` on G2: the link could not be checked because Auth was unreachable. */
export const SET_PASSWORD_ERROR_UNAVAILABLE = "unavailable";

/** Query value of `?error=` on G2: the temporary session of the invitation ran out (24 hours). */
export const SET_PASSWORD_ERROR_EXPIRED = "expired";

/**
 * Route handler that ends the temporary session of an invitation that is older than 24 hours
 * and shows G2 with the message that the link has expired (like `/auth/inactive`).
 */
export const INVITE_EXPIRED_PATH = "/auth/invite-expired";

/**
 * Same as `INVITE_EXPIRED_PATH`, for the temporary session of a "wachtwoord vergeten" link:
 * ends it and shows G2 with "De link is verlopen. Vraag een nieuwe link aan."
 */
export const RESET_EXPIRED_PATH = "/auth/reset-expired";

/** Where an invited user without a password goes (and where the confirm route sends them). */
export const SET_PASSWORD_INVITE_PATH = `${SET_PASSWORD_PATH}?mode=${SET_PASSWORD_MODE_INVITE}`;

/** Where a user in a recovery session goes: the one page that session may use. */
export const SET_PASSWORD_RESET_PATH = `${SET_PASSWORD_PATH}?mode=${SET_PASSWORD_MODE_RESET}`;

/**
 * The offline shell (ADR-0013). Public: it is static, holds no data, and the service worker has to
 * be able to show it after signing out.
 */
export const OFFLINE_PATH = "/offline";

/** The screen "Je bent uitgelogd" of the shell: another document than `/offline` with a hash. */
export const SIGNED_OUT_SHELL_PATH = `${OFFLINE_PATH}?signed-out`;

/**
 * The saved copy for working without a connection (design offline 6.4). The proxy lets it through
 * without a session because the route checks the caller itself and answers 401 as JSON: a redirect
 * to the login page would look like a successful answer to the phone.
 */
export const OFFLINE_SNAPSHOT_PATH = "/api/offline/v1/snapshot";

/**
 * Pages that work without a session. `/auth/clear-session` must be reachable without one:
 * it is where stale session cookies are removed. `/auth/finish-sign-out`
 * too: it answers somebody without the marker cookie itself. `/auth/confirm` is where the link in the
 * invitation mail arrives (the visitor has no session yet) and `/set-password` shows the
 * "link is no longer valid" message to visitors without one; the page decides for itself
 * what a visitor may see. `/forgot-password` is where somebody who cannot sign in asks for a link.
 */
const PUBLIC_PATHS = [
  LOGIN_PATH,
  FORGOT_PASSWORD_PATH,
  CLEAR_SESSION_PATH,
  CONFIRM_PATH,
  FINISH_SIGN_OUT_PATH,
  OFFLINE_PATH,
  SET_PASSWORD_PATH,
];

/** API paths that pass the proxy without a session: exactly this path, nothing below it. */
const PUBLIC_API_PATHS = [OFFLINE_SNAPSHOT_PATH];

export function homePathForRole(role: UserRole): string {
  return HOME_PATHS[role];
}

export function isPublicPath(pathname: string): boolean {
  return (
    PUBLIC_API_PATHS.includes(pathname) ||
    PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
  );
}

/**
 * The optimistic access check of the proxy: returns the path to redirect to, or `null`
 * when the request may continue. It only knows whether the token looks valid, so it only
 * keeps visitors without a session off protected pages. It deliberately does not send
 * signed-in users away from `/login`: the proxy cannot verify the session with the Auth
 * server, so that decision (with `getAuthState`) belongs to the login page. Deciding it
 * here as well could make `/login` and `/` redirect to each other forever.
 */
export function accessRedirect(request: { pathname: string; signedIn: boolean }): string | null {
  if (!request.signedIn && !isPublicPath(request.pathname)) {
    return LOGIN_PATH;
  }
  return null;
}
