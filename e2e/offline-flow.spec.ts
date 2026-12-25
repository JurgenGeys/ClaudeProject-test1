import type { Page } from "@playwright/test";

import { EMPTY_PHONE, openWithCopy, phoneContents } from "./support/phone";
import { BACKOFFICE, type TestUser } from "./support/test-users";
import { expect, test as base } from "./support/test";
import {
  changeTaskInstructions,
  createCustomer,
  createTasksWithStatus,
  ensureUser,
  removeCustomersNamed,
  removeTasksOf,
  removeUser,
} from "./support/users";

/**
 * Reading without a connection from start to end (BT-O08, the last task of phase 1). The parts are
 * tested one by one in the other offline specs; this is the day of a technician in one go.
 */

type Fixtures = { kevin: TestUser; token: string };

const test = base.extend<Fixtures>({
  kevin: async ({}, run) => {
    const random = Math.random().toString(36).slice(2, 8);
    const user: TestUser = {
      email: `e2e-flow-${Date.now()}-${random}@example.com`,
      fullName: `Kevin Dag ${random}`,
      role: "technician",
    };
    await ensureUser(user);
    await run(user);
    await removeTasksOf(user.email);
    await removeUser(user.email);
  },
  token: async ({}, run) => {
    const token = `Zqxflow${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
    await run(token);
    await removeCustomersNamed(token);
  },
});

test.beforeEach(({ isMobile }) => {
  test.skip(!isMobile, "Working offline is for the technician's phone");
});

/** An assigned task of today. */
async function taskToday(user: TestUser, token: string): Promise<number> {
  const customerId = await createCustomer(`${token} klant`, BACKOFFICE.email, {
    street: "Teststraat 1",
    postalCode: "9000",
    city: "Gent",
  });
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format();
  const [number] = await createTasksWithStatus(user.email, BACKOFFICE.email, customerId, [
    { status: "assigned", scheduledDate: today },
  ]);
  return number;
}

/** Everything in Cache Storage as one text: the shell and its files, never anything of an account. */
function cachedText(page: Page) {
  return page.evaluate(async () => {
    const texts: string[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        texts.push(request.url, await (await cache.match(request))!.text());
      }
    }
    return texts.join("\n");
  });
}

const bar = (page: Page) => page.getByRole("status");
const taskHeading = (page: Page, token: string) =>
  page.getByRole("heading", { level: 1, name: `${token} klant` });
const text = (page: Page, value: string) => page.getByText(value).filter({ visible: true });

test("BT-O08, US-40 AC-1, AC-2, US-41 AC-1, AC-3, AC-4, US-42 AC-1, AC-3: read without a connection, update, sign out", async ({
  page,
  context,
  kevin,
  token,
}) => {
  const number = await taskToday(kevin, token);
  const changed = "Nieuwe afspraak: via de achterdeur";
  await openWithCopy(page, kevin, token);

  // Offline: the list and the task, out of the copy.
  await context.setOffline(true);
  await page.goto("/my-tasks");
  await expect(bar(page)).toContainText(/Offline · bijgewerkt vandaag om \d\d:\d\d/);
  await page
    .getByRole("link")
    .filter({ hasText: `#${number}` })
    .click();
  await expect(taskHeading(page, token)).toBeVisible();
  await expect(text(page, "E2E-taak")).toBeVisible();

  // The office changes the task; back online the copy follows by itself.
  await changeTaskInstructions(number, changed);
  await context.setOffline(false);
  await expect(bar(page)).toHaveText("Je bent weer online. Je taken zijn bijgewerkt.");
  await expect(text(page, changed)).toBeVisible();
  await page.goto(`/my-tasks/${number}`);
  await expect(text(page, changed)).toBeVisible();

  // Offline once more: the new text was saved on the phone.
  await context.setOffline(true);
  await page.goto(`/my-tasks/${number}`);
  await expect(page).toHaveURL(`/offline#/taak/${number}`);
  await expect(text(page, changed)).toBeVisible();

  // Signing out with a connection leaves nothing behind.
  await context.setOffline(false);
  await page.goto("/my-tasks");
  await page.getByRole("button", { name: "Uitloggen" }).click();
  await expect(page).toHaveURL("/login?reason=signed-out");
  await expect(
    page.getByText("Je bent uitgelogd. Er staan geen taken of klantgegevens meer op deze gsm."),
  ).toBeVisible();
  expect(await phoneContents(page)).toEqual(EMPTY_PHONE);
  const cached = await cachedText(page);
  expect(cached).not.toContain(token);
  expect(cached).not.toContain(kevin.fullName);
});
