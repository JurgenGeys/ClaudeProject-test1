import { NextResponse } from "next/server";

import { getDb } from "@/db/client";
import { recordAccessDenied } from "@/lib/audit";
import { endExpiredSession } from "@/lib/auth/expired-session";
import { AuthError, getCurrentSession, requireRole, type CurrentUser } from "@/lib/auth/session";
import { getCompanyPhone } from "@/lib/company";
import { describeError } from "@/lib/describe-error";
import type { OfflineApiError } from "@/lib/offline/schemas";
import { buildOfflineSnapshot } from "@/lib/tasks/offline-snapshot";

/** Customer data: no browser, service worker or host may keep this answer. */
const NO_STORE = { "Cache-Control": "no-store" };

function refuse(status: number, error: OfflineApiError): NextResponse {
  return NextResponse.json({ error }, { status, headers: NO_STORE });
}

function refusalFor(error: AuthError): NextResponse {
  switch (error.code) {
    case "forbidden":
      return refuse(403, "forbidden");
    case "inactive":
      return refuse(403, "account_inactive");
    case "session-expired":
      return refuse(401, "session_expired");
    case "unavailable":
      return refuse(503, "retry");
    case "unauthenticated":
    case "password-pending":
    case "invite-expired":
    case "reset-pending":
    case "reset-expired":
      return refuse(401, "signed_out");
  }
}

/**
 * `GET /api/offline/v1/snapshot` (design offline 6.4, ADR-0013): what the phone of the signed-in
 * technician keeps for working without a connection. It takes no input: whose data it is follows
 * from the session only. Reading your own data is not written to the audit log (decision Jurgen,
 * 23/12/2026); a signed-in user of another role is noted as `access_denied`, like everywhere, and
 * a session older than 7 days is ended and noted as `session_expired`.
 */
export async function GET() {
  let user: CurrentUser;
  try {
    user = await requireRole("technician");
  } catch (error) {
    if (!(error instanceof AuthError)) {
      throw error;
    }
    await recordAccessDenied(getDb(), error, {
      operation: "offline/snapshot",
      requiredRole: "technician",
    });
    // The phone only hears 401, so this request ends the session itself (ADR-0008, design 6.2).
    if (error.code === "session-expired" && error.userId) {
      await endExpiredSession(error.userId);
    }
    return refusalFor(error);
  }

  try {
    const session = await getCurrentSession();
    if (!session) {
      return refuse(503, "retry");
    }
    const snapshot = await buildOfflineSnapshot({
      user,
      session,
      now: new Date(),
      companyPhone: getCompanyPhone(),
    });
    return NextResponse.json(snapshot, { headers: NO_STORE });
  } catch (error) {
    // Only the kind of error: the message of a failed query holds its parameters (6.5).
    console.error(`Offline snapshot failed: ${describeError(error)}`);
    return refuse(503, "retry");
  }
}
