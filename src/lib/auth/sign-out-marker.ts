/**
 * The marker cookie "signing out" (design offline 5.8 and 8.5). The session cookie is HttpOnly, so
 * without a connection the app cannot remove it. This cookie tells the server to refuse everything
 * until the sign-out has been completed. Shared by the phone, the proxy and the route.
 */
import { SESSION_COOKIE_MAX_AGE_SECONDS } from "@/lib/supabase/cookie-options";

/** `__Host-`: only this host can set it, and only as `Secure`, so no other site can sign anybody out. */
export const SIGN_OUT_COOKIE = "__Host-sign_out_pending";

/**
 * `lax` like the session cookie: it must go along whenever the session cookie does, also when the
 * app is opened through a link in a mail or message.
 */
export const SIGN_OUT_COOKIE_ATTRIBUTES = { path: "/", secure: true, sameSite: "lax" } as const;

/** Client only. Synchronous: the cookie is there as soon as this returns. */
export function setSignOutMarker(): void {
  document.cookie = `${SIGN_OUT_COOKIE}=1; Path=/; Secure; SameSite=Lax; Max-Age=${SESSION_COOKIE_MAX_AGE_SECONDS}`;
}

/** Client only. */
export function hasSignOutMarker(): boolean {
  return document.cookie.split("; ").some((pair) => pair.startsWith(`${SIGN_OUT_COOKIE}=`));
}
