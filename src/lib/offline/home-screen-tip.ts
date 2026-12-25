/** "Niet nu" on the tip about the home screen (design offline 5.7). Client only. */
import { withStore } from "./sign-out/local-data";

/** How long the tip stays away (proposal N-5 of the design). */
export const HOME_SCREEN_TIP_HIDDEN_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

export function isHomeScreenTipHidden(now: Date): Promise<boolean> {
  return withStore((store) => store.isHomeScreenTipHidden(now));
}

export function hideHomeScreenTip(now: Date): Promise<void> {
  const until = new Date(now.getTime() + HOME_SCREEN_TIP_HIDDEN_DAYS * DAY_MS);
  return withStore((store) => store.hideHomeScreenTip(until));
}
