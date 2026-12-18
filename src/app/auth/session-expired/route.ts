import { NextResponse, type NextRequest } from "next/server";

import { getDb } from "@/db/client";
import { tryRecordAuditEvent } from "@/lib/audit";
import { endLocalSession } from "@/lib/auth/login-redirect";
import { LOGIN_PATH, LOGIN_REASON_SESSION_EXPIRED } from "@/lib/auth/routes";
import { getAuthState } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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

  // Noted first, then revoked. Safety goes before logging: `tryRecordAuditEvent` never throws (a
  // failure only goes to the server log), so a log that cannot be written never keeps a session
  // that is too old alive. The actor and the object are the profile of this session.
  await tryRecordAuditEvent(getDb(), {
    action: "session_expired",
    outcome: "refused",
    actorId: state.userId,
    objectId: state.userId,
  });

  // Also removes the cookies when Auth cannot be reached; otherwise the session would stay and
  // this page could send the visitor round in circles. Then the refresh token lives on at
  // Supabase, which is told in the server log (no identifiers).
  const endedAtAuth = await endLocalSession(await createSupabaseServerClient());
  if (!endedAtAuth) {
    console.error("Revoking an expired session at Supabase Auth failed.");
  }

  const loginUrl = new URL(LOGIN_PATH, request.url);
  loginUrl.searchParams.set("reason", LOGIN_REASON_SESSION_EXPIRED);
  return NextResponse.redirect(loginUrl);
}
