/** How a screen asks for a new copy, without knowing who fetches it. Client only. */
export const SYNC_REQUEST_EVENT = "offline:sync-requested";

export function requestSync(): void {
  window.dispatchEvent(new Event(SYNC_REQUEST_EVENT));
}
