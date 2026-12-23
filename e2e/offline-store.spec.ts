import { readFile } from "node:fs/promises";
import path from "node:path";

import type { Page } from "@playwright/test";
import ts from "typescript";

import type { OfflineStore } from "../src/lib/offline/store/offline-store";
import type { OfflineSnapshot } from "../src/lib/offline/store/types";

import { expect, test } from "./support/test";

/**
 * The offline store against the real IndexedDB and Web Crypto of a browser (BT-O03, design offline
 * 8.4). No screen uses the store yet, so the test transpiles its source files and serves them on
 * the origin of the app; the production build has no test hook.
 */

// A service worker would answer requests before the route below sees them.
test.use({ serviceWorkers: "block" });

const MODULES = "/__e2e__/offline-store/";
const SOURCES = path.join(__dirname, "../src/lib/offline/store");

type StoreWindow = Window & { store: OfflineStore };

async function openStore(page: Page): Promise<void> {
  await page.route(`**${MODULES}*`, async (route) => {
    const name = path.basename(new URL(route.request().url()).pathname);
    const source = await readFile(path.join(SOURCES, `${name}.ts`), "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    await route.fulfill({ contentType: "text/javascript", body: outputText });
  });
  await page.goto("/offline");
  await page.addScriptTag({
    type: "module",
    content: `
      import { createIndexedDbDatabase } from "${MODULES}indexed-db";
      import { createOfflineStore } from "${MODULES}offline-store";
      window.store = createOfflineStore(createIndexedDbDatabase());
    `,
  });
  await page.waitForFunction(() => "store" in window);
}

const SNAPSHOT: OfflineSnapshot = {
  account: { id: "technician-1", name: "Kevin Janssens" },
  session: {
    tag: "session-1",
    startedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  },
  serverTime: new Date().toISOString(),
  today: new Date().toISOString().slice(0, 10),
  companyPhone: null,
  tasks: [
    {
      number: 1042,
      status: "assigned",
      customerName: "Bakkerij Peeters",
      workType: "maintenance",
      scheduledDate: new Date().toISOString().slice(0, 10),
      startTime: "09:00:00",
      estimatedMinutes: 45,
      locationStreet: "Dorpsstraat 1",
      locationPostalCode: "2340",
      locationCity: "Vlimmeren",
      customerPhone: null,
      customerNotes: null,
      instructions: "Filters vervangen",
      version: "1",
      pickedUpAt: null,
    },
  ],
  rejected: [],
};

const save = (page: Page) =>
  page.evaluate(
    (snapshot) => (window as unknown as StoreWindow).store.save(snapshot, new Date()),
    SNAPSHOT,
  );

const read = (page: Page) =>
  page.evaluate(async () => {
    const result = await (window as unknown as StoreWindow).store.read({ now: new Date() });
    return result.status === "ready"
      ? result.snapshot.tasks.map((task) => task.customerName)
      : result.status;
  });

/** Reads IndexedDB without the store: how many records there are and what is in them. */
const inspect = (page: Page) =>
  page.evaluate(async () => {
    const done = <T>(request: IDBRequest<T>) =>
      new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const database = await done(indexedDB.open("planning-offline"));
    const counts: Record<string, number> = {};
    let text = "";
    for (const name of database.objectStoreNames) {
      const store = database.transaction(name).objectStore(name);
      const values = (await done(store.getAll())) as { data?: ArrayBuffer }[];
      counts[name] = values.length;
      for (const value of values) {
        text += value.data ? new TextDecoder().decode(value.data) : JSON.stringify(value);
      }
    }
    database.close();
    return { counts, text };
  });

const EMPTY = { keys: 0, meta: 0, outbox: 0, rejected: 0, tasks: 0 };

test("BT-O03: what is stored is encrypted with a key that cannot be exported", async ({ page }) => {
  await openStore(page);
  await expect(save(page)).resolves.toBe("saved");

  const { counts, text } = await inspect(page);
  // `control` holds the counter of wipes; the first save starts from an empty database.
  expect(counts).toEqual({ control: 1, keys: 1, meta: 1, outbox: 0, rejected: 1, tasks: 1 });
  expect(text).not.toMatch(/Peeters|Kevin|Dorpsstraat/);

  const key = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open("planning-offline");
      request.onsuccess = () => resolve(request.result);
    });
    const { key } = await new Promise<{ key: CryptoKey }>((resolve) => {
      const request = database.transaction("keys").objectStore("keys").get("key");
      request.onsuccess = () => resolve(request.result);
    });
    database.close();
    const exported = await crypto.subtle.exportKey("raw", key).then(
      () => "exported",
      (error: Error) => error.name,
    );
    return { extractable: key.extractable, exported };
  });
  expect(key).toEqual({ extractable: false, exported: "InvalidAccessError" });

  // The key survives a reload, so the data can be read again without a connection to a server.
  await openStore(page);
  await expect(read(page)).resolves.toEqual(["Bakkerij Peeters"]);
});

test("BT-O03: without the key the data cannot be read", async ({ page }) => {
  await openStore(page);
  await save(page);

  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open("planning-offline");
      request.onsuccess = () => resolve(request.result);
    });
    const transaction = database.transaction("keys", "readwrite");
    transaction.objectStore("keys").clear();
    await new Promise((resolve) => (transaction.oncomplete = resolve));
    database.close();
  });

  await expect(read(page)).resolves.toBe("empty");
  expect((await inspect(page)).counts).toEqual({ control: 1, ...EMPTY });
});

test("BT-O03: after wiping, IndexedDB still exists and holds no data", async ({ page }) => {
  await openStore(page);
  await save(page);

  await page.evaluate(() => (window as unknown as StoreWindow).store.wipeForSignOut());

  const { counts } = await inspect(page);
  // Only the flag "signing out" and the counter of wipes are left.
  expect(counts).toEqual({ control: 2, ...EMPTY });
  await expect(save(page)).resolves.toBe("signing-out");
});

test("BT-O03: an open connection does not hold back an upgrade by another tab", async ({
  page,
}) => {
  await openStore(page);
  await save(page);

  // The store reloads the page when a newer release upgrades the database.
  const reloaded = page.waitForEvent("load");
  const other = await page.context().newPage();
  await other.goto("/offline");
  const upgraded = await other.evaluate(
    () =>
      new Promise((resolve) => {
        const request = indexedDB.open("planning-offline", 2);
        request.onsuccess = () => {
          request.result.close();
          resolve("upgraded");
        };
        request.onblocked = () => resolve("blocked");
      }),
  );

  expect(upgraded).toBe("upgraded");
  await reloaded;
});

test("BT-O03: after the database was deleted the next save opens a new one", async ({ page }) => {
  await openStore(page);
  await save(page);

  await page.evaluate(
    () =>
      new Promise((resolve) => {
        indexedDB.deleteDatabase("planning-offline").onsuccess = resolve;
      }),
  );

  await expect(save(page)).resolves.toBe("saved");
  await expect(read(page)).resolves.toEqual(["Bakkerij Peeters"]);
});
