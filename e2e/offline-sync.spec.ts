import type { Page } from "@playwright/test";

import { openStore, type StoreWindow } from "./support/offline-store";
import { signInAs } from "./support/sign-in";
import { BACKOFFICE, type TestUser } from "./support/test-users";
import { expect, test as base } from "./support/test";
import {
  cancelTaskAsOffice,
  changeTaskInstructions,
  createCustomer,
  createTasksWithStatus,
  ensureUser,
  reassignTask,
  removeCustomersNamed,
  removeTasksOf,
  removeUser,
} from "./support/users";

/**
 * Keeping the copy on the phone up to date (BT-O04, design offline 8.6). The office acts through
 * the database, like a colleague would. What the phone holds is read with the real store in a
 * second page of the same browser. Every test makes its own technicians, customer and tasks.
 */

// Needed to read the store (see `support/offline-store.ts`); the worker plays no part in updating.
base.use({ serviceWorkers: "block" });

type Fixtures = {
  technicians: { kevin: TestUser; jens: TestUser };
  token: string;
};

async function makeTechnician(prefix: string, name: string): Promise<TestUser> {
  const random = Math.random().toString(36).slice(2, 8);
  const user: TestUser = {
    email: `e2e-${prefix}-${Date.now()}-${random}@example.com`,
    fullName: `${name} ${random}`,
    role: "technician",
  };
  await ensureUser(user);
  return user;
}

const test = base.extend<Fixtures>({
  technicians: async ({}, run) => {
    const kevin = await makeTechnician("sync-a", "Kevin Sync");
    const jens = await makeTechnician("sync-b", "Jens Sync");
    await run({ kevin, jens });
    for (const user of [kevin, jens]) {
      await removeTasksOf(user.email);
      await removeUser(user.email);
    }
  },
  token: async ({}, run) => {
    const token = `Zqxsync${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
    await run(token);
    await removeCustomersNamed(token);
  },
});

test.beforeEach(({ isMobile }) => {
  test.skip(!isMobile, "Working offline is for the technician's phone");
});

/** Assigned tasks of today, which are the ones the phone keeps. Returns their numbers. */
async function tasksToday(user: TestUser, token: string, count: number): Promise<number[]> {
  const customerId = await createCustomer(`${token} klant`, BACKOFFICE.email, {
    street: "Teststraat 1",
    postalCode: "9000",
    city: "Gent",
  });
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format();
  return createTasksWithStatus(
    user.email,
    BACKOFFICE.email,
    customerId,
    Array.from({ length: count }, () => ({ status: "assigned", scheduledDate: today }) as const),
  );
}

/** What the phone holds now; `null` when there is nothing to read. */
const heldBy = (reader: Page) =>
  reader.evaluate(async () => {
    const result = await (window as unknown as StoreWindow).store.read({ now: new Date() });
    if (result.status !== "ready") return null;
    return {
      syncedAt: result.snapshot.syncedAt,
      tasks: result.snapshot.tasks.map(({ number, status, instructions }) => ({
        number,
        status,
        instructions,
      })),
    };
  });

async function openReader(page: Page): Promise<Page> {
  const reader = await page.context().newPage();
  await openStore(reader);
  await page.bringToFront();
  return reader;
}

test("US-41 AC-1, AC-3, AC-4: the copy follows the office once the connection is back", async ({
  page,
  context,
  technicians: { kevin },
  token,
}) => {
  const [number] = await tasksToday(kevin, token, 1);
  await signInAs(page, kevin);
  const reader = await openReader(page);
  await expect
    .poll(async () => (await heldBy(reader))?.tasks)
    .toEqual([{ number, status: "assigned", instructions: "E2E-taak" }]);
  const first = (await heldBy(reader))!.syncedAt;

  await context.setOffline(true);
  await changeTaskInstructions(number, "Nieuwe afspraak: via de achterdeur");
  await context.setOffline(false);

  // Nothing is done on the page: the return of the connection is enough.
  await expect
    .poll(async () => (await heldBy(reader))?.tasks[0].instructions)
    .toBe("Nieuwe afspraak: via de achterdeur");
  expect((await heldBy(reader))!.syncedAt > first).toBe(true);

  // With a connection the pages show what the server says.
  await page.goto(`/my-tasks/${number}`);
  await expect(page.getByText("Nieuwe afspraak: via de achterdeur")).toBeVisible();
});

test("US-41 AC-2: a task that was cancelled or given away leaves the phone", async ({
  page,
  technicians: { kevin, jens },
  token,
}) => {
  const [kept, cancelled, moved] = await tasksToday(kevin, token, 3);
  await signInAs(page, kevin);
  const reader = await openReader(page);
  await expect
    .poll(async () => (await heldBy(reader))?.tasks.map((task) => task.number))
    .toEqual([kept, cancelled, moved]);

  await cancelTaskAsOffice(cancelled, BACKOFFICE.email);
  await reassignTask(moved, jens.email);
  await page.goto("/my-tasks");

  await expect
    .poll(async () => (await heldBy(reader))?.tasks.map((task) => task.number))
    .toEqual([kept]);
  await expect(page.locator(`a[href="/my-tasks/${kept}"]`)).toBeVisible();
  await expect(page.locator(`a[href="/my-tasks/${moved}"]`)).toHaveCount(0);
});

test("BT-O04: picking up a task updates the copy without leaving the page", async ({
  page,
  technicians: { kevin },
  token,
}) => {
  const [number] = await tasksToday(kevin, token, 1);
  await signInAs(page, kevin, `/my-tasks/${number}`);
  const reader = await openReader(page);
  await expect.poll(async () => (await heldBy(reader))?.tasks[0].status).toBe("assigned");

  await page.getByRole("button", { name: "Oppikken" }).click();
  await page.getByRole("button", { name: "Ja, ik vertrek" }).click();

  await expect.poll(async () => (await heldBy(reader))?.tasks[0].status).toBe("picked_up");
});
