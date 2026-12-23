import { NextResponse, type NextRequest } from "next/server";

import { getDb } from "@/db/client";
import { tryRecordAuditEvent } from "@/lib/audit";
import { revokeExpiredSession, sessionExpiredEvent } from "@/lib/auth/expired-session";
import { LOGIN_PATH, LOGIN_REASON_SESSION_EXPIRED } from "@/lib/auth/routes";
import { getAuthState } from "@/lib/auth/session";

/**
 * Where a page sends a user whose session was created more than 7 days ago (ADR-0008). Server
 * Components cannot remove cookies, a route handler can: it ends the session at Supabase
 * (`signOut` with scope `local`: only this session, so the refresh token stops working, and the
 * sessions of the same user on other devices are left alone) and shows the login page with
 * "Je sessie is verlopen. Meld je opnieuw aan."
 *
 * It only signs out when the session really is too old, so a crafted link cannot sign anybody
 * else out. Anyone else is sent on to the start page.
 */
export async function GET(request: NextRequest) {
  const state = await getAuthState();
  if (state.status !== "session-expired") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // The two steps of `endExpiredSession`, written out because the guard of ADR-0007 wants to see
  // the write in the handler itself: noted first, then revoked.
  await tryRecordAuditEvent(getDb(), sessionExpiredEvent(state.userId));
  await revokeExpiredSession();

  const loginUrl = new URL(LOGIN_PATH, request.url);
  loginUrl.searchParams.set("reason", LOGIN_REASON_SESSION_EXPIRED);
  return NextResponse.redirect(loginUrl);
}
