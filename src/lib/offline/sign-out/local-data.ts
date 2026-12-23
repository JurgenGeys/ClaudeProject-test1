/** The store of the phone, opened for one step of signing out and closed again. Client only. */
import { isOfflineAllowed } from "../platform";
import { createIndexedDbDatabase } from "../store/indexed-db";
import { createOfflineStore, type OfflineStore } from "../store/offline-store";

/** A device on which the app never keeps anything has nothing to wipe (US-48). */
export function canKeepData(): boolean {
  return typeof indexedDB !== "undefined" && isOfflineAllowed();
}

export async function withStore<T>(work: (store: OfflineStore) => Promise<T>): Promise<T> {
  const store = createOfflineStore(createIndexedDbDatabase());
  try {
    return await work(store);
  } finally {
    store.close();
  }
}

/** `false` when the data could not be wiped. */
export async function wipeForSignOut(): Promise<boolean> {
  if (!canKeepData()) {
    return true;
  }
  try {
    await withStore((store) => store.wipeForSignOut());
    return true;
  } catch {
    return false;
  }
}
