/** Where the phone goes when it may no longer show data (design offline 8.5). Client only. */
import {
  LOGIN_PATH,
  LOGIN_REASON_DISABLED,
  LOGIN_REASON_SESSION_EXPIRED,
  OFFLINE_PATH,
  SESSION_EXPIRED_PATH,
} from "@/lib/auth/routes";
import { hasSignOutMarker } from "@/lib/auth/sign-out-marker";

import type { OfflineApiError } from "../schemas";
import { isServerReachable, leaveSignedOutDocument } from "./leave";
import { finishSignOut } from "./sign-out";

/** A refusal of the server, or the end of the session by the clock of the phone. */
export type EndedReason = Exclude<OfflineApiError, "retry"> | "expired_on_phone";

/** The address in the shell that says the session is over. It only chooses a message. */
export const EXPIRED_SHELL_HASH = "#/verlopen";

const AFTER_REFUSAL: Record<Exclude<EndedReason, "expired_on_phone">, string> = {
  signed_out: LOGIN_PATH,
  // The route that refused has ended the session already.
  session_expired: `${LOGIN_PATH}?reason=${LOGIN_REASON_SESSION_EXPIRED}`,
  // G1 ends the session itself when it is still there. Straight to the route that does so would lose
  // the message when another request got there first.
  account_inactive: `${LOGIN_PATH}?reason=${LOGIN_REASON_DISABLED}`,
  forbidden: "/",
};

/** The clock of the phone can be wrong, so the server decides when it can be asked. */
async function leaveAfterExpiry(): Promise<void> {
  if (await isServerReachable()) {
    leaveSignedOutDocument(SESSION_EXPIRED_PATH);
  } else if (window.location.pathname !== OFFLINE_PATH) {
    // The shell itself shows the message already.
    leaveSignedOutDocument(`${OFFLINE_PATH}${EXPIRED_SHELL_HASH}`);
  }
}

export async function leaveEndedSession(reason: EndedReason): Promise<void> {
  // The proxy refuses with `signed_out` too while the marker is there: that is our own sign-out.
  if (hasSignOutMarker()) {
    await finishSignOut();
  } else if (reason === "expired_on_phone") {
    await leaveAfterExpiry();
  } else {
    leaveSignedOutDocument(AFTER_REFUSAL[reason]);
  }
}
