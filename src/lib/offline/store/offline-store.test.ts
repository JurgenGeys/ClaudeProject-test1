// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { staticSecurityHeaders } from "../../security-headers";
import { createKey, encrypt, type StoredKey } from "./crypto";
import { dataStores, type OfflineDatabase } from "./database";
import { createMemoryDatabase, type MemoryDatabase } from "./memory-database";
import { createOfflineStore, type OfflineStore } from "./offline-store";
import type { OfflineSnapshot } from "./types";

const NOW = new Date("2026-12-23T08:00:00.000Z");
const EXPIRES_AT = "2026-12-30T07:00:00.000Z";

function snapshotFor(accountId: string, customerName = "Bakkerij Peeters"): OfflineSnapshot {
  return {
    account: { id: accountId, name: "Kevin Janssens" },
    session: { tag: "session-1", startedAt: "2026-12-23T07:00:00.000Z", expiresAt: EXPIRES_AT },
    serverTime: "2026-12-23T08:00:00.000Z",
    today: "2026-12-23",
    companyPhone: "014 00 00 00",
    tasks: [
      {
        number: 1042,
        status: "assigned",
        customerName,
        workType: "maintenance",
        scheduledDate: "2026-12-23",
        startTime: "09:00:00",
        estimatedMinutes: 45,
        locationStreet: "Dorpsstraat 1",
        locationPostalCode: "2340",
        locationCity: "Vlimmeren",
        customerPhone: "014 11 11 11",
        customerNotes: null,
        instructions: "Filters vervangen",
        version: "2026-12-22T10:00:00.000000Z",
        pickedUpAt: null,
      },
    ],
    rejected: [],
  };
}

function setup(): { database: MemoryDatabase; store: OfflineStore } {
  const database = createMemoryDatabase();
  return { database, store: createOfflineStore(database, { persist: async () => true }) };
}

const storedKey = (database: MemoryDatabase) =>
  database.contents().keys.get("key") as StoredKey | undefined;

const sizes = (database: MemoryDatabase) =>
  dataStores.map((name) => database.contents()[name].size);

const EMPTY = dataStores.map(() => 0);

describe("saving and reading", () => {
  it("gives back what was saved, with the moment of saving", async () => {
    const { store } = setup();

    await expect(store.save(snapshotFor("a"), NOW)).resolves.toBe("saved");

    await expect(store.read({ now: NOW, accountId: "a" })).resolves.toEqual({
      status: "ready",
      snapshot: { ...snapshotFor("a"), syncedAt: NOW.toISOString() },
    });
  });

  it("is empty before anything was saved", async () => {
    const { store } = setup();

    await expect(store.read({ now: NOW })).resolves.toEqual({ status: "empty" });
  });

  it("replaces everything, so a task that is gone from the snapshot is gone from the phone", async () => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);
    const firstKey = storedKey(database);

    await store.save({ ...snapshotFor("a"), tasks: [] }, NOW);

    const result = await store.read({ now: NOW });
    expect(result.status === "ready" && result.snapshot.tasks).toEqual([]);
    expect(storedKey(database)?.id).toBe(firstKey?.id);
  });
});

describe("encryption", () => {
  it("keeps no readable customer data in any store", async () => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);

    for (const name of ["meta", "tasks", "rejected"] as const) {
      const record = database.contents()[name].get("current") as { data: ArrayBuffer };
      expect(Object.keys(record).sort()).toEqual(["data", "iv"]);
      const text = new TextDecoder().decode(record.data);
      expect(text).not.toMatch(/Peeters|Kevin|Dorpsstraat|session-1/);
    }
  });

  it("uses a key that cannot be exported", async () => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);
    const key = storedKey(database)!.key;

    expect(key.extractable).toBe(false);
    await expect(crypto.subtle.exportKey("raw", key)).rejects.toThrow();
    await expect(crypto.subtle.exportKey("jwk", key)).rejects.toThrow();
  });

  it.each([
    ["the key is gone", async (database: MemoryDatabase) => database.contents().keys.clear()],
    [
      "there is another key",
      async (database: MemoryDatabase) =>
        void database.contents().keys.set("key", await createKey()),
    ],
  ])("cannot read the data when %s, and then removes it", async (_case, breakKey) => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);

    await breakKey(database);

    await expect(store.read({ now: NOW })).resolves.toEqual({ status: "empty" });
    expect(sizes(database)).toEqual(EMPTY);
  });

  it("does not hide an error that is not about the key", async () => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);
    const notJson = await encrypt(storedKey(database)!.key, "meta", undefined);
    database.contents().meta.set("current", notJson);

    await expect(store.read({ now: NOW })).rejects.toThrow(SyntaxError);
  });

  it("never uses an IV twice, also not when saving again", async () => {
    const { database, store } = setup();
    const ivs: string[] = [];
    for (let save = 0; save < 2; save += 1) {
      await store.save(snapshotFor("a"), NOW);
      for (const name of ["meta", "tasks", "rejected"] as const) {
        const { iv } = database.contents()[name].get("current") as { iv: Uint8Array };
        ivs.push(iv.join(","));
      }
    }

    expect(new Set(ivs).size).toBe(6);
  });

  it("cannot read a record that was moved to another store", async () => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);
    const { tasks, rejected } = database.contents();
    const [ofTasks, ofRejected] = [tasks.get("current"), rejected.get("current")];
    tasks.set("current", ofRejected);
    rejected.set("current", ofTasks);

    await expect(store.read({ now: NOW })).resolves.toEqual({ status: "empty" });
  });

  it("binds the records to the account, even under the same key", async () => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);
    const ofAnother = await encrypt(storedKey(database)!.key, "tasks:b", []);
    database.contents().tasks.set("current", ofAnother);

    await expect(store.read({ now: NOW })).resolves.toEqual({ status: "empty" });
  });
});

describe("owner of the data", () => {
  it("wipes the data of another account unseen on opening", async () => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);

    await expect(store.read({ now: NOW, accountId: "b" })).resolves.toEqual({ status: "empty" });
    expect(sizes(database)).toEqual(EMPTY);
  });

  it("starts with a new key and an empty outbox when another account saves", async () => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);
    const keyOfA = storedKey(database);
    database.contents().outbox.set("action", "of account a");

    await store.save(snapshotFor("b", "Slagerij Maes"), NOW);

    expect(storedKey(database)?.id).not.toBe(keyOfA?.id);
    expect(database.contents().outbox.size).toBe(0);
    const result = await store.read({ now: NOW, accountId: "b" });
    expect(result.status === "ready" && result.snapshot.tasks[0]?.customerName).toBe(
      "Slagerij Maes",
    );
  });
});

describe("end of the session", () => {
  it("is still readable at the moment of expiresAt", async () => {
    const { store } = setup();
    await store.save(snapshotFor("a"), NOW);

    await expect(store.read({ now: new Date(EXPIRES_AT) })).resolves.toMatchObject({
      status: "ready",
    });
  });

  it("wipes everything one millisecond later", async () => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);

    const later = new Date(new Date(EXPIRES_AT).getTime() + 1);

    await expect(store.read({ now: later })).resolves.toEqual({ status: "expired" });
    expect(sizes(database)).toEqual(EMPTY);
  });

  it("counts an end that cannot be read as expired", async () => {
    const { store } = setup();
    const snapshot = snapshotFor("a");
    await store.save({ ...snapshot, session: { ...snapshot.session, expiresAt: "?" } }, NOW);

    await expect(store.read({ now: NOW })).resolves.toEqual({ status: "expired" });
  });
});

describe("wiping", () => {
  it("throws away the key and every data store, and keeps the other flags", async () => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);
    database.contents().outbox.set("action", "x");
    database.contents().control.set("homeScreenTipHiddenUntil", "2027-01-01");

    await store.wipe();

    expect(sizes(database)).toEqual(EMPTY);
    expect([...database.contents().control.keys()].sort()).toEqual([
      "homeScreenTipHiddenUntil",
      "wipeCount",
    ]);
    await expect(store.isSignOutPending()).resolves.toBe(false);
  });

  it("wipes and sets the flag in one transaction (wissen is één transactie)", async () => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);
    const transaction = vi.spyOn(database, "transaction");

    await store.wipeForSignOut();

    expect(transaction).toHaveBeenCalledTimes(1);
    expect(sizes(database)).toEqual(EMPTY);
    await expect(store.isSignOutPending()).resolves.toBe(true);
  });

  /** A database in which emptying the store `rejected` fails, so the whole wipe is rolled back. */
  function failingToClear(database: MemoryDatabase): OfflineStore {
    return createOfflineStore({
      close: () => database.close(),
      transaction: (mode, work) =>
        database.transaction(mode, (transaction) =>
          work({
            ...transaction,
            clear: (name) => {
              if (name === "rejected") throw new Error("disk full");
              transaction.clear(name);
            },
          }),
        ),
    });
  }

  it.each([
    ["signing out", (store: OfflineStore) => store.wipeForSignOut(), "signing-out", true],
    ["another wipe", (store: OfflineStore) => store.wipe(), "empty", false],
  ])(
    "leaves unreadable data when the wipe of %s fails, and removes it on the next read",
    async (_case, wipe, status, isFlagged) => {
      const { database, store } = setup();
      await store.save(snapshotFor("a"), NOW);

      await wipe(failingToClear(database));

      // The full wipe changed nothing, the small one took the key.
      expect(database.contents().tasks.size).toBe(1);
      expect(storedKey(database)).toBeUndefined();
      await expect(store.isSignOutPending()).resolves.toBe(isFlagged);
      await expect(store.read({ now: NOW })).resolves.toEqual({ status });
      expect(sizes(database)).toEqual(EMPTY);
    },
  );

  it("reports the error when the key cannot be thrown away either", async () => {
    const store = createOfflineStore({
      close: () => undefined,
      transaction: () => Promise.reject(new Error("disk gone")),
    });

    await expect(store.wipeForSignOut()).rejects.toThrow("disk gone");
  });

  it("writes and shows nothing while signing out (sync schrijft niets na de vlag)", async () => {
    const { database, store } = setup();
    await store.wipeForSignOut();

    await expect(store.save(snapshotFor("a"), NOW)).resolves.toBe("signing-out");
    await expect(store.read({ now: NOW })).resolves.toEqual({ status: "signing-out" });
    expect(sizes(database)).toEqual(EMPTY);

    await store.clearSignOutPending();
    await expect(store.save(snapshotFor("a"), NOW)).resolves.toBe("saved");
  });

  /** Runs `meanwhile` between looking at the database and writing, as another tab could. */
  function interrupted(database: MemoryDatabase, meanwhile: () => Promise<void>): OfflineStore {
    let done = false;
    return createOfflineStore({
      close: () => database.close(),
      transaction: async (mode, work) => {
        if (mode === "readwrite" && !done) {
          done = true;
          await meanwhile();
        }
        return database.transaction(mode, work);
      },
    });
  }

  it("drops a first save when there was a wipe meanwhile (no key to compare)", async () => {
    const { database, store } = setup();

    const late = interrupted(database, () => store.wipe());

    await expect(late.save(snapshotFor("a"), NOW)).resolves.toBe("discarded");
    expect(sizes(database)).toEqual(EMPTY);
  });

  it.each([
    ["signing out", (other: OfflineStore) => other.wipeForSignOut(), "signing-out"],
    ["a wipe", (other: OfflineStore) => other.wipe(), "discarded"],
  ])("drops a write that was under way during %s", async (_case, meanwhile, expected) => {
    const { database, store } = setup();
    await store.save(snapshotFor("a"), NOW);

    const late = interrupted(database, () => meanwhile(store));

    await expect(late.save(snapshotFor("a"), NOW)).resolves.toBe(expected);
    expect(sizes(database)).toEqual(EMPTY);
  });

  it("cannot be used after the connection is closed", async () => {
    const { store } = setup();

    store.close();

    await expect(store.save(snapshotFor("a"), NOW)).rejects.toThrow("closed");
  });
});

describe("persistent storage", () => {
  it("is asked once, after the first snapshot", async () => {
    const persist = vi.fn(async () => true);
    const store = createOfflineStore(createMemoryDatabase(), { persist });

    await store.save(snapshotFor("a"), NOW);
    await store.save(snapshotFor("a"), NOW);

    expect(persist).toHaveBeenCalledTimes(1);
  });

  it("changes nothing when the browser refuses", async () => {
    const store = createOfflineStore(createMemoryDatabase(), {
      persist: () => Promise.reject(new Error("no")),
    });

    await expect(store.save(snapshotFor("a"), NOW)).resolves.toBe("saved");
  });
});

describe("BT-O03: a private phone", () => {
  it("gets no permission request: storing, reading and wiping only use storage", async () => {
    const used: string[] = [];
    const persist = vi.fn(async () => false);
    vi.stubGlobal(
      "navigator",
      new Proxy(
        { storage: { persist } },
        {
          get(target, property) {
            used.push(String(property));
            return Reflect.get(target, property);
          },
        },
      ),
    );
    try {
      const store = createOfflineStore(createMemoryDatabase());
      await store.save(snapshotFor("a"), NOW);
      await store.read({ now: NOW });
      await store.wipeForSignOut();

      expect(used).toEqual(["storage"]);
      expect(persist).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("keeps camera and location switched off in the Permissions-Policy", () => {
    const policy = staticSecurityHeaders.find((header) => header.key === "Permissions-Policy");

    expect(policy?.value).toContain("geolocation=()");
    expect(policy?.value).toContain("camera=()");
  });
});
