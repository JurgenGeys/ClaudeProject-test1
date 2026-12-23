/**
 * The only way to the data the phone keeps (ADR-0013, design offline 7.3, 8.4 and 8.5): encrypted,
 * for one account at a time, never past the end of the session. Client only.
 */
import { createKey, decrypt, encrypt, type EncryptedRecord, type StoredKey } from "./crypto";
import { dataStores, type OfflineDatabase, type Transaction } from "./database";
import type { OfflineSnapshot, StoredSnapshot } from "./types";

/** Each data store that is filled holds one record under this key. */
const RECORD = "current";
const KEY = "key";
const SIGN_OUT_PENDING = "signOutPending";

export type SaveResult =
  | "saved"
  /** The user is signing out: nothing was written. */
  | "signing-out"
  /** The data was wiped or replaced while this write was being prepared: nothing was written. */
  | "discarded";

export type ReadResult =
  | { status: "ready"; snapshot: StoredSnapshot }
  | { status: "empty" }
  /** The session is over; the data has been wiped. */
  | { status: "expired" }
  | { status: "signing-out" };

export type OfflineStore = {
  /** Replaces everything with this snapshot. Data of another account is wiped first. */
  save(snapshot: OfflineSnapshot, now: Date): Promise<SaveResult>;
  /**
   * What may be shown now. Give `accountId` when the signed-in account is known: data of another
   * account is then wiped unseen. Call it on opening, on return to the app and every minute.
   */
  read(options: { now: Date; accountId?: string }): Promise<ReadResult>;
  /** Throws the key and all data away, in one transaction. */
  wipe(): Promise<void>;
  /** Like `wipe`, and sets the flag "signing out" in the same transaction: no writes after this. */
  wipeForSignOut(): Promise<void>;
  isSignOutPending(): Promise<boolean>;
  /** Only when signing out has been completed. */
  clearSignOutPending(): Promise<void>;
  /** Closes the connection; the store cannot be used afterwards. */
  close(): void;
};

export type OfflineStoreOptions = {
  /** Asks the browser not to clear this storage by itself. */
  persist?: () => Promise<unknown>;
};

type Meta = Omit<StoredSnapshot, "tasks" | "rejected">;

type Records = {
  signingOut: boolean;
  key: StoredKey | undefined;
  meta: EncryptedRecord | undefined;
  tasks: EncryptedRecord | undefined;
  rejected: EncryptedRecord | undefined;
};

function askPersistentStorage(): Promise<unknown> {
  return globalThis.navigator?.storage?.persist?.() ?? Promise.resolve();
}

async function isFlagSet(transaction: Transaction): Promise<boolean> {
  return (await transaction.get("control", SIGN_OUT_PENDING)) === true;
}

async function readKey(transaction: Transaction): Promise<StoredKey | undefined> {
  return (await transaction.get("keys", KEY)) as StoredKey | undefined;
}

async function readRecord(
  transaction: Transaction,
  store: "meta" | "tasks" | "rejected",
): Promise<EncryptedRecord | undefined> {
  return (await transaction.get(store, RECORD)) as EncryptedRecord | undefined;
}

function readRecords(database: OfflineDatabase): Promise<Records> {
  return database.transaction("readonly", async (transaction) => ({
    signingOut: await isFlagSet(transaction),
    key: await readKey(transaction),
    meta: await readRecord(transaction, "meta"),
    tasks: await readRecord(transaction, "tasks"),
    rejected: await readRecord(transaction, "rejected"),
  }));
}

/** `null` when there is nothing to read, or it cannot be decrypted (no key, or another one). */
async function decryptSnapshot(records: Records): Promise<StoredSnapshot | null> {
  const { key, meta, tasks, rejected } = records;
  if (!key || !meta || !tasks || !rejected) {
    return null;
  }
  try {
    return {
      ...(await decrypt<Meta>(key.key, meta)),
      tasks: await decrypt<StoredSnapshot["tasks"]>(key.key, tasks),
      rejected: await decrypt<StoredSnapshot["rejected"]>(key.key, rejected),
    };
  } catch (error) {
    // What Web Crypto throws for a wrong key or a changed record; anything else is a real error.
    if (error instanceof Error && error.name === "OperationError") {
      return null;
    }
    throw error;
  }
}

/** A date that cannot be read counts as expired. */
function isExpired(snapshot: StoredSnapshot, now: Date): boolean {
  return !(now.getTime() <= new Date(snapshot.session.expiresAt).getTime());
}

function clearData(transaction: Transaction): void {
  for (const store of dataStores) {
    transaction.clear(store);
  }
}

async function encryptSnapshot(key: CryptoKey, snapshot: OfflineSnapshot, now: Date) {
  const { account, session, serverTime, today, companyPhone } = snapshot;
  const meta: Meta = {
    account,
    session,
    serverTime,
    today,
    companyPhone,
    syncedAt: now.toISOString(),
  };
  return {
    meta: await encrypt(key, meta),
    tasks: await encrypt(key, snapshot.tasks),
    rejected: await encrypt(key, snapshot.rejected),
  };
}

async function saveSnapshot(
  database: OfflineDatabase,
  snapshot: OfflineSnapshot,
  now: Date,
): Promise<{ result: SaveResult; isFirst: boolean }> {
  // Encrypting cannot happen inside a transaction, so look first and check again when writing.
  const before = await readRecords(database);
  if (before.signingOut) {
    return { result: "signing-out", isFirst: false };
  }
  const stored = await decryptSnapshot(before);
  // A new key for an empty, unreadable or foreign database; the old data goes in the same step.
  const isReplacement = stored?.account.id !== snapshot.account.id;
  const key = !isReplacement && before.key ? before.key : await createKey();
  const records = await encryptSnapshot(key.key, snapshot, now);

  const result = await database.transaction<SaveResult>("readwrite", async (transaction) => {
    if (await isFlagSet(transaction)) {
      return "signing-out";
    }
    // Another key than before means: wiped or replaced meanwhile. Never bring an old key back.
    if ((await readKey(transaction))?.id !== before.key?.id) {
      return "discarded";
    }
    if (isReplacement) {
      clearData(transaction);
      transaction.put("keys", KEY, key);
    }
    transaction.put("meta", RECORD, records.meta);
    transaction.put("tasks", RECORD, records.tasks);
    transaction.put("rejected", RECORD, records.rejected);
    return "saved";
  });
  return { result, isFirst: isReplacement };
}

function wipeData(database: OfflineDatabase): Promise<void> {
  return database.transaction("readwrite", async (transaction) => clearData(transaction));
}

async function readSnapshot(
  database: OfflineDatabase,
  { now, accountId }: { now: Date; accountId?: string },
): Promise<ReadResult> {
  const records = await readRecords(database);
  if (records.signingOut) {
    return { status: "signing-out" };
  }
  if (!records.key && !records.meta && !records.tasks && !records.rejected) {
    return { status: "empty" };
  }
  const snapshot = await decryptSnapshot(records);
  if (!snapshot || (accountId !== undefined && snapshot.account.id !== accountId)) {
    await wipeData(database);
    return { status: "empty" };
  }
  if (isExpired(snapshot, now)) {
    await wipeData(database);
    return { status: "expired" };
  }
  return { status: "ready", snapshot };
}

export function createOfflineStore(
  database: OfflineDatabase,
  { persist = askPersistentStorage }: OfflineStoreOptions = {},
): OfflineStore {
  return {
    async save(snapshot, now) {
      const { result, isFirst } = await saveSnapshot(database, snapshot, now);
      if (result === "saved" && isFirst) {
        // Not waited for, and the answer changes nothing (design 8.4).
        persist().catch(() => undefined);
      }
      return result;
    },
    read: (options) => readSnapshot(database, options),
    wipe: () => wipeData(database),
    wipeForSignOut: () =>
      database.transaction("readwrite", async (transaction) => {
        transaction.put("control", SIGN_OUT_PENDING, true);
        clearData(transaction);
      }),
    isSignOutPending: () => database.transaction("readonly", isFlagSet),
    clearSignOutPending: () =>
      database.transaction("readwrite", async (transaction) => {
        transaction.delete("control", SIGN_OUT_PENDING);
      }),
    close: () => database.close(),
  };
}
