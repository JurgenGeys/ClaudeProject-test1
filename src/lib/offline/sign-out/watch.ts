/**
 * What a screen with data of the technician watches for, also on a device that keeps nothing
 * (design offline 8.5). Client only.
 */
import { SIGNED_OUT_SHELL_PATH } from "@/lib/auth/routes";
import { hasSignOutMarker } from "@/lib/auth/sign-out-marker";

import { onSignOutAnnounced, type SignOutMessage } from "./channel";
import { hidePage, isCurrentDocument, leaveSignedOutDocument } from "./leave";

export type SignOutWatchers = {
  /** The marker cookie appeared while this tab was away (it may have missed the message). */
  onMarker: () => void;
  /** Another tab signs out: let go of the store. */
  onElsewhere: () => void;
};

/** Returns the function that stops watching. */
export function watchSignOut({ onMarker, onElsewhere }: SignOutWatchers): () => void {
  // Back from the memory of the browser: always ask the server again, whatever the cookie says.
  const reloadRestored = (event: PageTransitionEvent) => {
    if (event.persisted) {
      window.location.reload();
    }
  };
  const lookWhenVisible = () => {
    if (document.visibilityState === "visible" && hasSignOutMarker()) {
      onMarker();
    }
  };
  const follow = (message: SignOutMessage) => {
    onElsewhere();
    if (message.type === "hide") {
      // The screen "Je bent uitgelogd" has nothing to hide.
      if (!isCurrentDocument(SIGNED_OUT_SHELL_PATH)) {
        hidePage();
      }
    } else if (!isCurrentDocument(message.to)) {
      leaveSignedOutDocument(message.to);
    }
  };

  window.addEventListener("pageshow", reloadRestored);
  document.addEventListener("visibilitychange", lookWhenVisible);
  const stopListening = onSignOutAnnounced(follow);
  return () => {
    window.removeEventListener("pageshow", reloadRestored);
    document.removeEventListener("visibilitychange", lookWhenVisible);
    stopListening();
  };
}
