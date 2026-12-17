import "server-only";

import type { Database } from "@/db/client";
import { AuthError } from "@/lib/auth/session";
import type { UserRole } from "@/lib/auth/roles";

import { tryRecordAuditEvent } from "./record";

/**
 * Notes `access_denied` (ADR-0007) when `requireRole` refused a signed-in user because of their
 * role. Call it in the `catch` of `requireRole`, with the name of the action or the route (chosen
 * in code, never taken from the request) and the role that was needed.
 *
 * Only a refusal of somebody who is signed in (`forbidden`) is written: it has an actor and is
 * bounded by who can sign in. The other refusals (not signed in, a disabled or expired session,
 * Auth not reachable) come from anybody on the internet or from an outage and would fill the log
 * without telling who did it. Never throws: a refusal stays a refusal.
 */
export async function recordAccessDenied(
  db: Pick<Database, "insert" | "delete" | "transaction">,
  error: unknown,
  input: { operation: string; requiredRole: UserRole },
): Promise<void> {
  if (!(error instanceof AuthError) || error.code !== "forbidden") {
    return;
  }
  await tryRecordAuditEvent(db, {
    action: "access_denied",
    outcome: "refused",
    actorId: error.userId ?? null,
    details: { required_role: input.requiredRole, operation: input.operation },
  });
}
