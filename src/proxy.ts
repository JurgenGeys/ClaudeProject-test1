import type { NextRequest } from "next/server";

import { contentSecurityPolicy, STRICT_TRANSPORT_SECURITY } from "@/lib/security-headers";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Next.js 16 name for what used to be `middleware.ts`. See `src/lib/supabase/proxy.ts` for the
 * session work; this adds the request-dependent security headers (see `src/lib/security-headers.ts`).
 */
export async function proxy(request: NextRequest) {
  // SPIKE (ADR-0008): a fresh nonce per request. Next.js reads it from the CSP request header
  // while rendering and puts it on its own scripts. Needs dynamic rendering (no cacheComponents).
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = contentSecurityPolicy({
    isDevelopment: process.env.NODE_ENV === "development",
    nonce,
  });
  request.headers.set("x-nonce", nonce);
  request.headers.set("Content-Security-Policy", policy);
  const response = await updateSession(request);
  response.headers.set("Content-Security-Policy", policy);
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
    // Everything except the Next.js build output and the favicon. The `public/` folder is
    // empty; when files are put there, list them here explicitly (a pattern such as "every
    // path ending in .png" would also skip a page route that happens to end like that).
    "/((?!_next/static/|_next/image|favicon\\.ico$).*)",
  ],
};
