/** The database in the browser: IndexedDB without a library (ADR-0013). Client only. */
import { storeNames, type OfflineDatabase, type Transaction } from "./database";

export const DATABASE_NAME = "planning-offline";
/** Raise it when a store is added or changes, and add the step in `createStores`. */
export const DATABASE_VERSION = 1;

export type IndexedDbOptions = {
  /**
   * Another tab of a newer release wants to upgrade the database. The connection is already
   * closed; this tab runs old code, so by default it reloads (design 7.3).
   */
  onUpgradeElsewhere?: () => void;
};

function createStores(database: IDBDatabase): void {
  for (const name of storeNames) {
    if (!database.objectStoreNames.contains(name)) {
      database.createObjectStore(name);
    }
  }
}

function open(onUpgradeElsewhere: () => void, onLost: () => void): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => createStores(request.result);
    request.onerror = () => reject(request.error ?? new Error("The IndexedDB request failed."));
    request.onsuccess = () => {
      const database = request.result;
      // An open connection would block the upgrade (and a delete) of another tab.
      database.onversionchange = (event) => {
        database.close();
        if (event.newVersion === null) {
          onLost(); // deleted: the next transaction opens a new one
        } else {
          onUpgradeElsewhere();
        }
      };
      // Closed by the browser itself, for example when the storage was cleared.
      database.onclose = onLost;
      resolve(database);
    };
  });
}

function toTransaction(native: IDBTransaction): Transaction {
  return {
    get: (store, key) =>
      new Promise((resolve, reject) => {
        const request = native.objectStore(store).get(key);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("The IndexedDB request failed."));
      }),
    put: (store, key, value) => void native.objectStore(store).put(value, key),
    delete: (store, key) => void native.objectStore(store).delete(key),
    clear: (store) => void native.objectStore(store).clear(),
  };
}

async function run<T>(
  database: IDBDatabase,
  mode: IDBTransactionMode,
  work: (transaction: Transaction) => Promise<T>,
): Promise<T> {
  const native = database.transaction(storeNames, mode);
  const finished = new Promise<void>((resolve, reject) => {
    native.oncomplete = () => resolve();
    native.onabort = () => reject(native.error ?? new Error("The transaction was aborted."));
  });
  // Handled from the start: an abort can arrive while `work` is still busy.
  finished.catch(() => undefined);
  try {
    const result = await work(toTransaction(native));
    await finished;
    return result;
  } catch (error) {
    // Keeps nothing of a half-done transaction.
    try {
      native.abort();
    } catch {
      // Already finished or aborted: there is nothing left to undo.
    }
    throw error;
  }
}

export function createIndexedDbDatabase(options: IndexedDbOptions = {}): OfflineDatabase {
  const onUpgradeElsewhere = options.onUpgradeElsewhere ?? (() => window.location.reload());
  let connection: Promise<IDBDatabase> | undefined;
  let closed = false;

  function forget(): void {
    connection = undefined;
  }

  function connect(): Promise<IDBDatabase> {
    connection ??= open(onUpgradeElsewhere, forget).catch((error: unknown) => {
      forget(); // the next call tries again
      throw error;
    });
    return connection;
  }

  return {
    async transaction(mode, work) {
      if (closed) {
        throw new Error("The offline database is closed.");
      }
      // After an upgrade elsewhere the connection stays closed and `transaction()` throws: on purpose.
      return run(await connect(), mode, work);
    },
    close() {
      closed = true;
      // Also closes a connection that is still being opened.
      connection?.then((database) => database.close()).catch(() => undefined);
    },
  };
}
