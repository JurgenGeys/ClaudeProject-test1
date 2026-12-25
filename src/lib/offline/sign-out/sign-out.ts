/** Signing out on the technician's phone, in the order of design offline 5.8. Client only. */
import { FINISH_SIGN_OUT_PATH, SIGNED_OUT_SHELL_PATH } from "@/lib/auth/routes";
import { setSignOutMarker } from "@/lib/auth/sign-out-marker";

import { announceSignOut } from "./channel";
import { hidePage, isCurrentDocument, isServerReachable, leaveSignedOutDocument } from "./leave";
import { wipeForSignOut } from "./local-data";

/**
 * Carries a sign-out as far as this phone can: marker, wipe, and then the server, or the screen
 * "Je bent uitgelogd" without a connection. Also for one that was interrupted. Stays in the
 * document only when that screen is already open and there is still no connection.
 */
export async function finishSignOut(): Promise<{ isWiped: boolean }> {
  // First, and synchronous: from here on the server refuses everything.
  setSignOutMarker();
  const isWiped = await wipeForSignOut();
  const to = (await isServerReachable()) ? FINISH_SIGN_OUT_PATH : SIGNED_OUT_SHELL_PATH;
  announceSignOut({ type: "leave", to });
  if (!isCurrentDocument(to)) {
    leaveSignedOutDocument(to);
  }
  return { isWiped };
}

/** The button "Uitloggen". */
export async function signOutFromPhone(): Promise<void> {
  setSignOutMarker();
  hidePage();
  announceSignOut({ type: "hide" });
  await finishSignOut();
}
