import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * How long the browser keeps the Supabase session cookies without a refresh: 7 days.
 *
 * `@supabase/ssr` writes the cookies again every time the session is refreshed (the proxy does
 * that when the access token, about an hour, has expired), so in practice this is an
 * inactivity limit: someone who uses the app at least once a week stays signed in, a lost
 * phone or a forgotten shared computer is signed out after a week of not being used. The
 * library default is 400 days. It is NOT an absolute maximum: for that, see the ADR proposal
 * in the pull request of issue #107.
 */
export const SESSION_COOKIE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

/**
 * Attributes for every Supabase session cookie (`sb-<project>-auth-token`, and its `.0`, `.1`
 * chunks). The one place where they are defined: `server.ts` (Server Components, Server
 * Actions, route handlers) and `proxy.ts` must both use it, otherwise a cookie written by one
 * would get other attributes than one written by the other.
 *
 * - `httpOnly`: JavaScript cannot read the cookie (no theft through XSS or a browser
 *   extension). Allowed because the browser client of `@supabase/ssr` is not used anywhere
 *   that must read the session; all session handling happens on the server.
 * - `secure`: only sent over https. Off on plain http, so that `localhost`, local development
 *   and CI keep working; see `isSecureRequest`.
 * - `maxAge` here is only what we intend; the library overrides it, see `withSessionLifetime`.
 * - `sameSite: "lax"` and `path: "/"`: the cookie goes along with normal navigation to the
 *   app, not with cross-site requests that change something.
 */
export function sessionCookieOptions(secure: boolean): CookieOptionsWithName {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
  };
}

/**
 * Whether the visitor reached the app over https. Behind a proxy or load balancer (Vercel) the
 * app itself sees http, and `x-forwarded-proto` tells the original protocol. A visitor can
 * send that header too, but it only changes the cookies in their own response.
 */
export function isSecureRequest(forwardedProto: string | null, urlProtocol?: string): boolean {
  const proto = forwardedProto?.split(",")[0]?.trim().toLowerCase();
  if (proto) {
    return proto === "https";
  }
  return urlProtocol === "https:";
}

/**
 * `@supabase/ssr` 0.12.7 ignores `maxAge` from `cookieOptions` when it writes a session: it
 * always uses its own 400 days (and 0 to remove a cookie). So the lifetime is applied here, on
 * the options that the library hands to `setAll`. A removal (`maxAge: 0`) is left alone.
 * `server.ts` and `proxy.ts` both call this for every cookie they write.
 */
export function withSessionLifetime<T extends { maxAge?: number }>(options: T): T {
  if (options.maxAge === 0) {
    return options;
  }
  return { ...options, maxAge: SESSION_COOKIE_MAX_AGE_SECONDS };
}
