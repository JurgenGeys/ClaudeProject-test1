/** The database in memory, for the unit tests of the store and of the code that uses it. */
import { storeNames, type OfflineDatabase, type StoreName, type Transaction } from "./database";

export type MemoryContents = Record<StoreName, Map<string, unknown>>;

export type MemoryDatabase = OfflineDatabase & {
  /** What is in the stores now, for assertions. */
  contents(): MemoryContents;
};

function copy(contents: MemoryContents): MemoryContents {
  return Object.fromEntries(
    storeNames.map((name) => [name, new Map(contents[name])]),
  ) as MemoryContents;
}

export function createMemoryDatabase(): MemoryDatabase {
  let committed = Object.fromEntries(storeNames.map((name) => [name, new Map()])) as MemoryContents;
  // One transaction after the other, like overlapping transactions in IndexedDB.
  let queue: Promise<unknown> = Promise.resolve();
  let closed = false;

  return {
    transaction(_mode, work) {
      if (closed) {
        return Promise.reject(new Error("The offline database is closed."));
      }
      const run = queue.then(async () => {
        const draft = copy(committed);
        const transaction: Transaction = {
          get: async (store, key) => draft[store].get(key),
          put: (store, key, value) => void draft[store].set(key, value),
          delete: (store, key) => void draft[store].delete(key),
          clear: (store) => draft[store].clear(),
        };
        const result = await work(transaction);
        committed = draft;
        return result;
      });
      queue = run.catch(() => undefined);
      return run;
    },
    close() {
      closed = true;
    },
    contents: () => committed,
  };
}
