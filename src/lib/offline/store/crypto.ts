/**
 * Encryption of what the phone keeps (option E2 of ADR-0013): AES-GCM with a key that cannot be
 * exported and exists only in the database. Throwing the key away makes left-over data unreadable.
 * It does not protect against someone with an unlocked phone or against injected script.
 * `context` says what a record is (store and account): it cannot be read as anything else.
 */

/** As it is kept in the store `keys`; a `CryptoKey` can be stored in IndexedDB as it is. */
export type StoredKey = { id: string; key: CryptoKey };

export type EncryptedRecord = { iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer };

const IV_BYTES = 12;

export async function createKey(): Promise<StoredKey> {
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    false, // not extractable: the bytes of the key never reach script
    ["encrypt", "decrypt"],
  );
  return { id: crypto.randomUUID(), key };
}

function parameters(iv: Uint8Array<ArrayBuffer>, context: string): AesGcmParams {
  return { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(context) };
}

export async function encrypt(
  key: CryptoKey,
  context: string,
  value: unknown,
): Promise<EncryptedRecord> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const plain = new TextEncoder().encode(JSON.stringify(value));
  const data = await crypto.subtle.encrypt(parameters(iv, context), key, plain);
  return { iv, data };
}

/** Throws when the key or the context differs from when writing, or the record was changed. */
export async function decrypt<T>(
  key: CryptoKey,
  context: string,
  record: EncryptedRecord,
): Promise<T> {
  const plain = await crypto.subtle.decrypt(parameters(record.iv, context), key, record.data);
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}
