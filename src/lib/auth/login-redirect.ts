import "server-only";

import { cookies } from "next/headers";

import { sessionCookieOptions } from "@/lib/supabase/cookie-options";

import { CLEAR_SESSION_PATH, LOGIN_PATH } from "./routes";

/** Cookies written by `@supabase/ssr` (`sb-<project>-auth-token`, possibly in chunks). */
export function isSessionCookieName(name: string): boolean {
  return name.startsWith("sb-");
}

/**
 * Where to send someone whom the Auth server calls "not signed in". When session cookies
 * are still present (expired or revoked session), the route handler `/auth/clear-session`
 * removes them first, because a Server Component cannot. Otherwise the stale cookies would
 * stay and the proxy would keep treating the visitor as signed in.
 */
export async function pathForSignedOutVisitor(): Promise<string> {
  const hasSessionCookies = (await cookies())
    .getAll()
    .some(({ name }) => isSessionCookieName(name));
  return hasSessionCookies ? CLEAR_SESSION_PATH : LOGIN_PATH;
}

/**
 * Ends the session of this browser for certain. `signOut` tells the Auth server and clears the
 * cookies through the Supabase client, but a temporary Auth error (network, server) can leave
 * the cookies in place, and then the visitor would stay "signed in" (and could loop). So the
 * result is not trusted: whatever happens, the Supabase session cookies are removed here.
 * Works in route handlers and Server Actions (Server Components cannot remove cookies).
 *
 * Returns whether Auth confirmed the sign-out (no error, nothing thrown). The cookies are gone
 * either way, but when this is `false` the session itself may still be alive at Auth, so a caller
 * that keeps a restriction on that session (a `recovery_sessions` row) must keep it (issue #41).
 */
export async function endLocalSession(supabase: {
  auth: { signOut(options: { scope: "local" }): PromiseLike<unknown> };
}): Promise<boolean> {
  let endedAtAuth = false;
  try {
    const result = await supabase.auth.signOut({ scope: "local" });
    endedAtAuth = !(
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      result.error
    );
  } catch {
    // The cookies are removed below either way.
  }
  const cookieStore = await cookies();
  // A cookie is only removed when path and domain match the ones it was written with, so they come
  // from the same options that write it (`sessionCookieOptions`). Today that is path `/` and no
  // domain; a `domain` added there is then followed here (issue #172).
  const { path, domain } = sessionCookieOptions(false);
  for (const { name } of cookieStore.getAll()) {
    if (isSessionCookieName(name)) {
      cookieStore.delete({ name, path, domain });
    }
  }
  return endedAtAuth;
}
