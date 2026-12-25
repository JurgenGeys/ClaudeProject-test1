import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { endLocalSession } from "@/lib/auth/login-redirect";
import {
  FINISH_SIGN_OUT_RETRY_PARAM,
  FINISH_SIGN_OUT_RETRY_VALUE,
  LOGIN_SIGNED_OUT_PATH,
} from "@/lib/auth/routes";
import { signOutCookie } from "@/lib/auth/sign-out-marker";
import { stuckSignOutPage } from "@/lib/auth/stuck-sign-out-page";
import { getCompanyName, getCompanyPhone } from "@/lib/company";
import { shouldUseSecureCookiesFor } from "@/lib/supabase/cookie-options";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Completes a sign-out from a technician's phone (design offline 8.5): ends this session at
 * Supabase and removes its cookies and the marker cookie. Without the marker it does nothing, and
 * no other site can set that cookie, so a link to this address signs nobody out.
 *
 * With `?retry=1` (the marker survived the first time) it never redirects again.
 */
export async function GET(request: NextRequest) {
  const marker = signOutCookie(shouldUseSecureCookiesFor(request));
  if (!request.cookies.has(marker.name)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  await endLocalSession(await createSupabaseServerClient());
  (await cookies()).set(marker.name, "", { ...marker.attributes, maxAge: 0 });

  const retry = request.nextUrl.searchParams.get(FINISH_SIGN_OUT_RETRY_PARAM);
  if (retry !== FINISH_SIGN_OUT_RETRY_VALUE) {
    return NextResponse.redirect(new URL(LOGIN_SIGNED_OUT_PATH, request.url));
  }
  const page = stuckSignOutPage({
    companyName: getCompanyName(),
    companyPhone: getCompanyPhone(),
  });
  return new NextResponse(page, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}
