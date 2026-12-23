import "server-only";

import { getDb } from "@/db/client";
import { tryRecordAuditEvent } from "@/lib/audit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { endLocalSession } from "./login-redirect";

// Ending a session that is older than the maximum (ADR-0008), for route handlers: they can remove
// cookies. Call it only when `getAuthState` or `requireRole` said `session-expired`.

/** The audit event: the actor and the object are the profile of the session. */
export function sessionExpiredEvent(userId: string) {
  return {
    action: "session_expired",
    outcome: "refused",
    actorId: userId,
    objectId: userId,
  } as const;
}

/**
 * Revokes this session at Supabase (`signOut` with scope `local`: the sessions of the same user
 * on other devices are left alone) and removes its cookies.
 */
export async function revokeExpiredSession(): Promise<void> {
  // Also removes the cookies when Auth cannot be reached; otherwise the session would stay and
  // the visitor could be sent round in circles. Then the refresh token lives on at Supabase,
  // which is told in the server log (no identifiers).
  const endedAtAuth = await endLocalSession(await createSupabaseServerClient());
  if (!endedAtAuth) {
    console.error("Revoking an expired session at Supabase Auth failed.");
  }
}

/**
 * Noted first, then revoked. Safety goes before logging: `tryRecordAuditEvent` never throws (a
 * failure only goes to the server log), so a log that cannot be written never keeps a session
 * that is too old alive.
 */
export async function endExpiredSession(userId: string): Promise<void> {
  await tryRecordAuditEvent(getDb(), sessionExpiredEvent(userId));
  await revokeExpiredSession();
}
