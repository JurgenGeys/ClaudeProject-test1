import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * How long the browser keeps the Supabase session cookies without a refresh: 7 days.
 *
 * `@supabase/ssr` writes the cookies again every time the session is refreshed (the proxy does
 * that when the access token, about an hour, has expired), so in practice this is an
 * inactivity limit: someone who uses the app at least once a week stays signed in, a lost
 * phone or a forgotten shared computer is signed out after a week of not being used. The
 * library default is 400 days. It is NOT an absolute maximum: that is enforced on the server, 7 days
 * after signing in (`SESSION_MAX_AGE_MS`, ADR-0008).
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
 * - No `domain`, on purpose: the cookie then belongs to the exact host only. Adding one has a
 *   consequence: a cookie can only be removed with the same `path` and `domain`. `endLocalSession`
 *   (`login-redirect.ts`) reads both from here, so it follows, but a cookie that an earlier
 *   version wrote with another domain stays until it expires.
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

/**
 * `secure` for the session cookies: true when the visitor came over https (see
 * `isSecureRequest`), or when `SITE_URL` (the public address of the application) starts with
 * `https://`. The second rule is the safety net for a deployment where no `x-forwarded-proto`
 * arrives and the code has no request address (`server.ts`). `getSiteUrl` only accepts plain
 * http for a local address, so a production `SITE_URL` is always https, while `localhost` (local
 * development, CI, the ZAP scan) stays http and keeps working without Secure. Not `getSiteUrl`
 * itself: that one throws when `SITE_URL` is missing, which must not break signing in.
 */
export function shouldUseSecureCookies(
  forwardedProto: string | null,
  urlProtocol?: string,
  siteUrl: string | undefined = process.env.SITE_URL,
): boolean {
  return (
    isSecureRequest(forwardedProto, urlProtocol) ||
    (siteUrl?.trim().toLowerCase().startsWith("https://") ?? false)
  );
}

/** `shouldUseSecureCookies` for a request that the proxy or a route handler has at hand. */
export function shouldUseSecureCookiesFor(request: {
  headers: Headers;
  nextUrl: { protocol: string };
}): boolean {
  return shouldUseSecureCookies(request.headers.get("x-forwarded-proto"), request.nextUrl.protocol);
}

const CHUNK_SUFFIX = /\.(0|[1-9][0-9]*)$/;

/** `sb-x-auth-token.1` and `sb-x-auth-token` both belong to the item `sb-x-auth-token`. */
function baseName(cookieName: string): string {
  return cookieName.replace(CHUNK_SUFFIX, "");
}

/**
 * The cookies to write for one `setAll` call of `@supabase/ssr`: the lifetime applied
 * (`withSessionLifetime`) plus the siblings of every session that is written.
 *
 * A long session is split over `sb-x-auth-token.0`, `.1`, ... The library only hands over the
 * pieces whose value changed. A piece that did not change would keep its old expiry date (and,
 * for people who were already signed in, its old attributes) while `.0` gets the new ones, so
 * `.1` could expire first and break the session. So every existing piece of the same item that
 * is not part of this call is written again, with its own value and the options of the piece
 * that is written. A piece that is part of the call (also one that is removed, `maxAge: 0`) is
 * left alone: removing stays removing.
 */
export function sessionCookiesToWrite<T extends { maxAge?: number }>(
  cookiesToSet: { name: string; value: string; options: T }[],
  existing: { name: string; value: string }[],
): { name: string; value: string; options: T }[] {
  const written = cookiesToSet.map(({ name, value, options }) => ({
    name,
    value,
    options: withSessionLifetime(options),
  }));
  const inBatch = new Set(cookiesToSet.map(({ name }) => name));
  const optionsPerItem = new Map<string, T>();
  for (const { name, options } of written) {
    if (options.maxAge !== 0 && !optionsPerItem.has(baseName(name))) {
      optionsPerItem.set(baseName(name), options);
    }
  }
  const siblings = existing.flatMap(({ name, value }) => {
    const options = optionsPerItem.get(baseName(name));
    return options && !inBatch.has(name) ? [{ name, value, options }] : [];
  });
  return [...written, ...siblings];
}
