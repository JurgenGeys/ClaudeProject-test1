import type { NextRequest } from "next/server";

import { signOutPendingResponse } from "@/lib/auth/sign-out-pending";
import { contentSecurityPolicy, STRICT_TRANSPORT_SECURITY } from "@/lib/security-headers";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Next.js 16 name for what used to be `middleware.ts`. See `src/lib/supabase/proxy.ts` for the
 * session work; this adds the request-dependent security headers (see `src/lib/security-headers.ts`).
 * While a phone is signing out, `signOutPendingResponse` answers instead: before the session work,
 * which would otherwise refresh the session cookie once more (design offline 8.5).
 */
export async function proxy(request: NextRequest) {
  const response = signOutPendingResponse(request) ?? (await updateSession(request));
  response.headers.set(
    "Content-Security-Policy",
    contentSecurityPolicy({ isDevelopment: process.env.NODE_ENV === "development" }),
  );
  if (process.env.NODE_ENV === "production" && isHttps(request)) {
    response.headers.set("Strict-Transport-Security", STRICT_TRANSPORT_SECURITY);
  }
  return response;
}

/** Behind the host's load balancer the request itself is plain http; it says so in a header. */
function isHttps(request: NextRequest): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return (forwarded ?? request.nextUrl.protocol.replace(":", "")) === "https";
}

export const config = {
  matcher: [
    // Everything except the Next.js build output, the favicon and the files a browser loads for the
    // app on the home screen (no session involved; `sw.js` has its own headers in next.config.ts).
    // Files in `public/` are listed here one by one (a pattern such as "every path ending in .png"
    // would also skip a page route that happens to end like that).
    "/((?!_next/static/|_next/image|favicon\\.ico$|sw\\.js$|manifest\\.webmanifest$|apple-icon/180$|apple-icon/192$|apple-icon/512$).*)",
  ],
};
