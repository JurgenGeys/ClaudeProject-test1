/** When the copy on the phone is updated and checked (design offline 8.4 and 8.6). Client only. */
import type { EndedReason } from "../sign-out/leave-ended-session";
import type { OfflineStore, ReadResult } from "../store/offline-store";
import { SYNC_REQUEST_EVENT } from "./request-sync";
import { syncSnapshot, type SyncResult } from "./sync-snapshot";

export const SYNC_INTERVAL_MS = 5 * 60 * 1000;
/** How often the end of the session is checked while the app is open (US-43 AC-2). */
export const EXPIRY_CHECK_INTERVAL_MS = 60 * 1000;

/** Only the kind of error: what the store holds is personal data. */
function warn(error: unknown): void {
  console.warn("Offline sync failed", error instanceof Error ? error.name : typeof error);
}

/**
 * Runs one update at a time. A request during an update gives one more afterwards: the answer that
 * is on its way can be from before the change that was asked for.
 */
function oneAtATime(task: () => Promise<unknown>): () => void {
  let running = false;
  let again = false;
  async function drain(): Promise<void> {
    running = true;
    do {
      again = false;
      await task().catch(warn);
    } while (again);
    running = false;
  }
  // Not async: it is used as an event listener and a timer, which expect nothing back.
  return () => {
    if (running) {
      again = true;
    } else {
      void drain();
    }
  };
}

/** For a screen that shows the copy. */
export type SyncListeners = {
  onSync?: (result: SyncResult) => void;
  /** The end of the session was checked; `read` is what may be shown now. */
  onCheck?: (read: ReadResult) => void;
  onEnded?: (reason: EndedReason) => void;
};

/**
 * Updates on request, on return to the app, when the connection is back and every 5 minutes.
 * Returns the function that stops all of it.
 */
export function startSyncSchedule(
  store: OfflineStore,
  accountId: string,
  { onSync, onCheck, onEnded }: SyncListeners = {},
): () => void {
  let stopped = false;
  const sync = oneAtATime(async () => {
    if (!stopped) {
      // Not inside the call of the listener: without one the update would then not run at all.
      const result = await syncSnapshot(store, accountId, onEnded);
      onSync?.(result);
    }
  });
  const checkExpiry = () =>
    void store
      .read({ now: new Date(), accountId })
      .then((read) => onCheck?.(read))
      .catch(warn);
  // Checked first: without a connection the update tells nothing about the end of the session.
  const syncWhenVisible = () => {
    if (document.visibilityState === "visible") {
      checkExpiry();
      sync();
    }
  };

  window.addEventListener(SYNC_REQUEST_EVENT, sync);
  window.addEventListener("online", sync);
  document.addEventListener("visibilitychange", syncWhenVisible);
  const syncTimer = setInterval(sync, SYNC_INTERVAL_MS);
  const expiryTimer = setInterval(checkExpiry, EXPIRY_CHECK_INTERVAL_MS);

  return () => {
    stopped = true;
    window.removeEventListener(SYNC_REQUEST_EVENT, sync);
    window.removeEventListener("online", sync);
    document.removeEventListener("visibilitychange", syncWhenVisible);
    clearInterval(syncTimer);
    clearInterval(expiryTimer);
  };
}
