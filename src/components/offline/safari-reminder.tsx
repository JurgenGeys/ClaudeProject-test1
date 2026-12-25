"use client";

import { isIOS, isStandalone } from "@/lib/offline/platform";

/**
 * The app on the home screen of an iPhone and Safari keep their own cookies (design offline 5.8).
 * Render it on the client only: it reads the device.
 */
export function SafariReminder() {
  return isIOS() && isStandalone() ? (
    <span className="mt-1 block">Ben je ook in Safari aangemeld? Log daar apart uit.</span>
  ) : null;
}
