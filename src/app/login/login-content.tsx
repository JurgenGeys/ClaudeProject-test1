import { redirect } from "next/navigation";

import { LocalDataGuard } from "@/components/offline/local-data-guard";

import { pathForSignedOutVisitor } from "@/lib/auth/login-redirect";
import { LOGIN_MESSAGES } from "@/lib/auth/messages";
import {
  INACTIVE_PATH,
  LOGIN_CLEARED_PARAM,
  LOGIN_CLEARED_VALUE,
  LOGIN_PATH,
  INVITE_EXPIRED_PATH,
  LOGIN_REASON_DISABLED,
  LOGIN_REASON_SESSION_EXPIRED,
  LOGIN_REASON_SIGNED_OUT,
  RESET_EXPIRED_PATH,
  SESSION_EXPIRED_PATH,
  SET_PASSWORD_INVITE_PATH,
  SET_PASSWORD_RESET_PATH,
  homePathForRole,
} from "@/lib/auth/routes";
import { getAuthState } from "@/lib/auth/session";
import { getCompanyPhone } from "@/lib/company";

import { LoginForm } from "./login-form";

/**
 * Decides what the login page shows. The proxy does not do this: it cannot verify the
 * session with the Auth server, and a redirect there could loop with `/`.
 */
export async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { reason, [LOGIN_CLEARED_PARAM]: cleared } = await searchParams;
  const state = await getAuthState();

  if (state.status === "authenticated") {
    redirect(homePathForRole(state.user.role));
  }
  if (state.status === "inactive") {
    redirect(INACTIVE_PATH);
  }
  // Not again right after `/auth/session-expired` (it sends `?reason=expired`): when a cookie
  // survives its removal (own domain or path) the two would send each other round in circles. The
  // form is shown instead, with the message; a new sign-in overwrites the cookies (like `cleared`).
  if (state.status === "session-expired" && reason !== LOGIN_REASON_SESSION_EXPIRED) {
    redirect(SESSION_EXPIRED_PATH);
  }
  if (state.status === "invite-expired") {
    redirect(INVITE_EXPIRED_PATH);
  }
  if (state.status === "password-pending") {
    redirect(SET_PASSWORD_INVITE_PATH);
  }
  if (state.status === "reset-expired") {
    redirect(RESET_EXPIRED_PATH);
  }
  if (state.status === "reset-pending") {
    redirect(SET_PASSWORD_RESET_PATH);
  }
  if (state.status === "unauthenticated") {
    // Leftover cookies of a session that no longer exists are removed first. After that
    // there are none, so this cannot repeat. Should one survive anyway (a cookie with its own
    // domain or path that `delete` does not reach), the marker of `/auth/clear-session` stops the
    // round trip: the form is shown, and a new sign-in overwrites the cookies (issue #39).
    if (cleared !== LOGIN_CLEARED_VALUE) {
      const next = await pathForSignedOutVisitor();
      if (next !== LOGIN_PATH) {
        redirect(next);
      }
    }
  }

  const notice =
    state.status === "unavailable"
      ? LOGIN_MESSAGES.technicalProblem
      : reason === LOGIN_REASON_DISABLED
        ? LOGIN_MESSAGES.accountDisabled
        : reason === LOGIN_REASON_SESSION_EXPIRED
          ? LOGIN_MESSAGES.sessionExpired
          : undefined;
  return (
    <LocalDataGuard
      isAfterSignOut={reason === LOGIN_REASON_SIGNED_OUT}
      // An outage of Auth is no proof that nobody is signed in on this phone.
      hasNoSession={state.status !== "unavailable"}
      companyPhone={getCompanyPhone()}
    >
      <LoginForm notice={notice} />
    </LocalDataGuard>
  );
}
