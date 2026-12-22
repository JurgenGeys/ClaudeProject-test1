/**
 * What the phone or browser allows for working without a connection (design offline 8.2).
 * Client only: it reads `window` and `navigator`.
 */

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
