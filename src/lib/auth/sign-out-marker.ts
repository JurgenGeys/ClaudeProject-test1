/**
 * The marker cookie "signing out" (design offline 5.8 and 8.5). The session cookie is HttpOnly, so
 * without a connection the app cannot remove it. This cookie tells the server to refuse everything
 * until the sign-out has been completed. Shared by the phone, the proxy and the route.
 */
import { isSecureRequest, SESSION_COOKIE_MAX_AGE_SECONDS } from "@/lib/supabase/cookie-options";

/**
 * Name and attributes of the marker. `secure` follows the rule of the session cookies, otherwise
 * WebKit drops the marker on plain http (local development and CI). Over https the name starts with
 * `__Host-`: only this host can set it, and only as `Secure`, so no other site can sign anybody out.
 * That prefix requires `Secure`, so plain http has a name without it.
 *
 * `lax` like the session cookie: it must go along whenever the session cookie does, also when the
 * app is opened through a link in a mail or message.
 */
export function signOutCookie(secure: boolean) {
  return {
    name: secure ? "__Host-sign_out_pending" : "sign_out_pending",
    attributes: { path: "/", secure, sameSite: "lax" } as const,
  };
}

/** The phone sees neither the request headers nor `SITE_URL`: its own protocol decides. */
function phoneCookie() {
  return signOutCookie(isSecureRequest(null, location.protocol));
}

/** Client only. Synchronous: the cookie is there as soon as this returns. */
export function setSignOutMarker(): void {
  const { name, attributes } = phoneCookie();
  const secure = attributes.secure ? "Secure; " : "";
  document.cookie = `${name}=1; Path=/; ${secure}SameSite=Lax; Max-Age=${SESSION_COOKIE_MAX_AGE_SECONDS}`;
}

/** Client only. */
export function hasSignOutMarker(): boolean {
  const { name } = phoneCookie();
  return document.cookie.split("; ").some((pair) => pair.startsWith(`${name}=`));
}
