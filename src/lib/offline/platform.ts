/**
 * What the phone or browser allows for working without a connection (design offline 8.2).
 * Client only: it reads `window` and `navigator`.
 */

/** T6: how to put the app on the home screen (design offline 5.7). */
export const HOME_SCREEN_PATH = "/my-tasks/beginscherm";

export type Device = "iphone" | "android" | "other";

/** iOS tells with this property whether the page runs from the home screen. Nothing else has it. */
type IosNavigator = Navigator & { standalone?: boolean };

/** The app was opened from the home screen, without the address bar of the browser. */
export function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as IosNavigator).standalone === true
  );
}

export function isIOS(): boolean {
  return "standalone" in navigator;
}

/**
 * May anything be kept on this device? Not in Safari on an iPhone: the app on the home screen has
 * its own storage, so keeping data in Safari as well would leave a second copy (US-48).
 */
export function isOfflineAllowed(): boolean {
  return isStandalone() || !isIOS();
}

/** Which home screen instructions fit this device. An iPad counts as "iphone". */
export function deviceKind(): Device {
  if (isIOS()) return "iphone";
  return /Android/i.test(navigator.userAgent) ? "android" : "other";
}

/** The device to point to the home screen; `null` on a laptop and in the app that is there already. */
export function homeScreenHint(): Exclude<Device, "other"> | null {
  const device = deviceKind();
  return device === "other" || isStandalone() ? null : device;
}
