/**
 * What the proxy does while a phone is signing out (design offline 8.5): as long as the marker
 * cookie is there, the server runs nothing and shows nothing. The answer is made here, so the
 * request never reaches a page, Server Action or route handler. Only the cookie is looked at: no
 * call to Auth and no database (ADR-0008).
 */
import { NextResponse, type NextRequest } from "next/server";

import { shouldUseSecureCookiesFor } from "@/lib/supabase/cookie-options";

import {
  FINISH_SIGN_OUT_PATH,
  FINISH_SIGN_OUT_RETRY_PARAM,
  FINISH_SIGN_OUT_RETRY_VALUE,
  LOGIN_PATH,
  LOGIN_REASON_SIGNED_OUT,
} from "./routes";
import { signOutCookie } from "./sign-out-marker";

/** Headers of requests that Next.js makes from within the app. */
const APP_REQUEST_HEADERS = ["rsc", "next-action", "next-router-prefetch"];

/**
 * A page load of the browser, which may be sent on. Older browsers (Safari before 16.4) do not
 * say so with `Sec-Fetch-Mode`: there a plain GET outside `/api` counts.
 */
function isNavigation(request: NextRequest): boolean {
  const mode = request.headers.get("sec-fetch-mode");
  if (mode !== null) {
    return mode === "navigate";
  }
  return (
    request.method === "GET" &&
    !request.nextUrl.pathname.startsWith("/api/") &&
    !APP_REQUEST_HEADERS.some((header) => request.headers.has(header))
  );
}

/** `null` when no sign-out is pending: the request continues as usual. */
export function signOutPendingResponse(request: NextRequest): NextResponse | null {
  if (!request.cookies.has(signOutCookie(shouldUseSecureCookiesFor(request)).name)) {
    return null;
  }
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === FINISH_SIGN_OUT_PATH) {
    return NextResponse.next();
  }
  if (!isNavigation(request)) {
    return NextResponse.json(
      { error: "signed_out" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }
  const target = new URL(FINISH_SIGN_OUT_PATH, request.url);
  // Only the route sends somebody here, so the cookie survived it: one more attempt, then stop.
  if (pathname === LOGIN_PATH && searchParams.get("reason") === LOGIN_REASON_SIGNED_OUT) {
    target.searchParams.set(FINISH_SIGN_OUT_RETRY_PARAM, FINISH_SIGN_OUT_RETRY_VALUE);
  }
  // 303: a posted form becomes a GET, so nothing of it is processed.
  return NextResponse.redirect(target, 303);
}
