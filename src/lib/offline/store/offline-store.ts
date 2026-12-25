/**
 * The only way to the data the phone keeps (ADR-0013, design offline 7.3, 8.4 and 8.5): encrypted,
 * for one account at a time, never past the end of the session. Client only.
 */
import { offlineSnapshotSchema } from "../schemas";
import { createKey, decrypt, encrypt, type EncryptedRecord, type StoredKey } from "./crypto";
import { dataStores, type OfflineDatabase, type Transaction } from "./database";
import type { OfflineSnapshot, StoredSnapshot } from "./types";

/** Each data store that is filled holds one record under this key. */
const RECORD = "current";
const KEY = "key";
const SIGN_OUT_PENDING = "signOutPending";
/** Counts the wipes, so a write that was prepared before one is recognised. */
const WIPE_COUNT = "wipeCount";
/** Until when the tip about the home screen stays away (in `control`: no personal data). */
const HOME_SCREEN_TIP_HIDDEN_UNTIL = "homeScreenTipHiddenUntil";
/** The record of the account itself; the other records are bound to its account id. */
const META_CONTEXT = "meta";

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
  /**
   * Throws the key and all data away, in one transaction. When that fails, the key alone is thrown
   * away: what is left cannot be read any more (ADR-0013).
   */
  wipe(): Promise<void>;
  /** Like `wipe`, and sets the flag "signing out" in the same transaction: no writes after this. */
  wipeForSignOut(): Promise<void>;
  isSignOutPending(): Promise<boolean>;
  /** Only when signing out has been completed. */
  clearSignOutPending(): Promise<void>;
  /** Keeps the tip about the home screen away until then; a wipe does not bring it back. */
  hideHomeScreenTip(until: Date): Promise<void>;
  isHomeScreenTipHidden(now: Date): Promise<boolean>;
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
  wipeCount: number;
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

async function readWipeCount(transaction: Transaction): Promise<number> {
  return ((await transaction.get("control", WIPE_COUNT)) as number | undefined) ?? 0;
}

async function countWipe(transaction: Transaction): Promise<void> {
  transaction.put("control", WIPE_COUNT, (await readWipeCount(transaction)) + 1);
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
    wipeCount: await readWipeCount(transaction),
    key: await readKey(transaction),
    meta: await readRecord(transaction, "meta"),
    tasks: await readRecord(transaction, "tasks"),
    rejected: await readRecord(transaction, "rejected"),
  }));
}

function contextOf(store: "tasks" | "rejected", accountId: string): string {
  return `${store}:${accountId}`;
}

/**
 * `null` when there is nothing to read, it cannot be decrypted (no key, or another one), or it has
 * the format of an earlier release.
 */
async function decryptSnapshot(records: Records): Promise<StoredSnapshot | null> {
  const { key, meta, tasks, rejected } = records;
  if (!key || !meta || !tasks || !rejected) {
    return null;
  }
  try {
    const { syncedAt, ...fields } = await decrypt<Meta>(key.key, META_CONTEXT, meta);
    const id = fields.account?.id;
    const parsed = offlineSnapshotSchema.safeParse({
      ...fields,
      tasks: await decrypt(key.key, contextOf("tasks", id), tasks),
      rejected: await decrypt(key.key, contextOf("rejected", id), rejected),
    });
    return parsed.success ? { ...parsed.data, syncedAt } : null;
  } catch (error) {
    // What Web Crypto throws for a wrong key or a changed record; anything else is a real error.
    if (error instanceof Error && error.name === "OperationError") {
      return null;
    }
    throw error;
  }
}

/** Still valid at the moment of `expiresAt` itself (as `isSessionTooOld` on the server). */
function isExpired(snapshot: StoredSnapshot, now: Date): boolean {
  return now.getTime() > new Date(snapshot.session.expiresAt).getTime();
}

function hasData({ key, meta, tasks, rejected }: Records): boolean {
  return Boolean(key || meta || tasks || rejected);
}

async function clearData(transaction: Transaction): Promise<void> {
  await countWipe(transaction);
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
    meta: await encrypt(key, META_CONTEXT, meta),
    tasks: await encrypt(key, contextOf("tasks", account.id), snapshot.tasks),
    rejected: await encrypt(key, contextOf("rejected", account.id), snapshot.rejected),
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
    // Wiped or replaced meanwhile. The counter also covers a first save, when there is no key yet;
    // the key covers another first save that was quicker.
    if (
      (await readWipeCount(transaction)) !== before.wipeCount ||
      (await readKey(transaction))?.id !== before.key?.id
    ) {
      return "discarded";
    }
    if (isReplacement) {
      await clearData(transaction);
      transaction.put("keys", KEY, key);
    }
    transaction.put("meta", RECORD, records.meta);
    transaction.put("tasks", RECORD, records.tasks);
    transaction.put("rejected", RECORD, records.rejected);
    return "saved";
  });
  return { result, isFirst: isReplacement };
}

/**
 * Everything in one transaction. When that fails, a second and as small as possible one still sets
 * the flag (when signing out) and throws the key away, which makes left-over data unreadable.
 */
async function wipeData(
  database: OfflineDatabase,
  { isSigningOut = false }: { isSigningOut?: boolean } = {},
): Promise<void> {
  const setFlag = (transaction: Transaction) => {
    if (isSigningOut) {
      transaction.put("control", SIGN_OUT_PENDING, true);
    }
  };
  try {
    await database.transaction("readwrite", async (transaction) => {
      setFlag(transaction);
      await clearData(transaction);
    });
  } catch {
    // When this fails too, its error reaches the caller: then nothing is guaranteed.
    await database.transaction("readwrite", async (transaction) => {
      setFlag(transaction);
      await countWipe(transaction);
      transaction.delete("keys", KEY);
    });
  }
}

async function readSnapshot(
  database: OfflineDatabase,
  { now, accountId }: { now: Date; accountId?: string },
): Promise<ReadResult> {
  const records = await readRecords(database);
  if (records.signingOut) {
    // Left over when the wipe of signing out could only throw the key away.
    if (hasData(records)) {
      await wipeData(database);
    }
    return { status: "signing-out" };
  }
  if (!hasData(records)) {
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
    wipeForSignOut: () => wipeData(database, { isSigningOut: true }),
    isSignOutPending: () => database.transaction("readonly", isFlagSet),
    clearSignOutPending: () =>
      database.transaction("readwrite", async (transaction) => {
        transaction.delete("control", SIGN_OUT_PENDING);
      }),
    hideHomeScreenTip: (until) =>
      database.transaction("readwrite", async (transaction) => {
        transaction.put("control", HOME_SCREEN_TIP_HIDDEN_UNTIL, until.toISOString());
      }),
    isHomeScreenTipHidden: (now) =>
      database.transaction("readonly", async (transaction) => {
        const until = await transaction.get("control", HOME_SCREEN_TIP_HIDDEN_UNTIL);
        return typeof until === "string" && now.getTime() < new Date(until).getTime();
      }),
    close: () => database.close(),
  };
}
