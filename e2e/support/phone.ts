/** What a technician's phone keeps, for the tests about working without a connection. */
import type { Page } from "@playwright/test";

import { signInAs } from "./sign-in";
import type { TestUser } from "./test-users";
import { expect } from "./test";

/** How many records each store of the phone holds, and whether the sign-out flag is set. */
export function phoneContents(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ records: number; isSigningOut: boolean }>((resolve, reject) => {
        const open = indexedDB.open("planning-offline");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const database = open.result;
          const stores = [...database.objectStoreNames];
          if (!stores.includes("control")) {
            database.close();
            return resolve({ records: 0, isSigningOut: false });
          }
          const transaction = database.transaction(stores);
          let records = 0;
          for (const name of stores.filter((store) => store !== "control")) {
            const count = transaction.objectStore(name).count();
            count.onsuccess = () => (records += count.result);
          }
          const flag = transaction.objectStore("control").get("signOutPending");
          transaction.oncomplete = () => {
            database.close();
            resolve({ records, isSigningOut: flag.result === true });
          };
        };
      }),
  );
}

export const EMPTY_PHONE = { records: 0, isSigningOut: false };

/** Signs in and opens "Mijn taken" so that the phone holds the copy and the shell. */
export async function openWithCopy(page: Page, user: TestUser, token: string): Promise<void> {
  await signInAs(page, user);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.reload();
  await expect(page.getByText(`${token} klant`).first()).toBeVisible();
  await expect.poll(async () => (await phoneContents(page)).records).toBeGreaterThan(0);
}
