/**
 * The little the offline store needs of a database: transactions over named key-value stores.
 * IndexedDB in the app, memory in the unit tests (ADR-0013: no `idb`, no `fake-indexeddb`).
 */

/** The stores with data of an account: emptied on every wipe (design 7.3). */
export const dataStores = ["meta", "tasks", "outbox", "rejected", "keys"] as const;

/** `control` holds flags without personal data; it is never emptied. */
export const storeNames = [...dataStores, "control"] as const;

export type StoreName = (typeof storeNames)[number];

export type Transaction = {
  get(store: StoreName, key: string): Promise<unknown>;
  put(store: StoreName, key: string, value: unknown): void;
  delete(store: StoreName, key: string): void;
  clear(store: StoreName): void;
};

export type OfflineDatabase = {
  /**
   * Runs `work` in one transaction over all stores: all of its changes are kept, or none. `work`
   * may only wait for `get`: IndexedDB ends a transaction that waits for anything else.
   */
  transaction<T>(
    mode: "readonly" | "readwrite",
    work: (transaction: Transaction) => Promise<T>,
  ): Promise<T>;
  /** Closes the connection for good: a later transaction fails instead of opening it again. */
  close(): void;
};
