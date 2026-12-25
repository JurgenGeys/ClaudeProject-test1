import AxeBuilder from "@axe-core/playwright";
import type { BrowserContext, Page } from "@playwright/test";

import { visible } from "./support/locators";
import { signInAs } from "./support/sign-in";
import { BACKOFFICE, type TestUser } from "./support/test-users";
import { expect, test as base } from "./support/test";
import {
  createCustomer,
  createTasksWithStatus,
  ensureUser,
  removeCustomersNamed,
  removeTasksOf,
  removeUser,
} from "./support/users";

/**
 * T1 and T2 without a connection, and the connection bar (BT-O05, design offline 5.1 to 5.3).
 * Every test makes its own technician, customer and tasks.
 */

type Fixtures = { kevin: TestUser; token: string };

const test = base.extend<Fixtures>({
  kevin: async ({}, run) => {
    const random = Math.random().toString(36).slice(2, 8);
    const user: TestUser = {
      email: `e2e-shell-${Date.now()}-${random}@example.com`,
      fullName: `Kevin Schil ${random}`,
      role: "technician",
    };
    await ensureUser(user);
    await run(user);
    await removeTasksOf(user.email);
    await removeUser(user.email);
  },
  token: async ({}, run) => {
    const token = `Zqxshell${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
    await run(token);
    await removeCustomersNamed(token);
  },
});

test.beforeEach(({ isMobile }) => {
  test.skip(!isMobile, "Working offline is for the technician's phone");
});

const SNAPSHOT = "**/api/offline/v1/snapshot";

const day = (offset: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(
    Date.now() + offset * 24 * 60 * 60 * 1000,
  );

/** Two tasks for today (one of them picked up) and one for tomorrow. */
async function makeTasks(user: TestUser, token: string) {
  const customerId = await createCustomer(`${token} klant`, BACKOFFICE.email, {
    street: "Teststraat 1",
    postalCode: "9000",
    city: "Gent",
  });
  const [assigned, pickedUp, tomorrow] = await createTasksWithStatus(
    user.email,
    BACKOFFICE.email,
    customerId,
    [
      { status: "assigned", scheduledDate: day(0) },
      { status: "picked_up", scheduledDate: day(0) },
      { status: "assigned", scheduledDate: day(1) },
    ],
  );
  return { assigned, pickedUp, tomorrow };
}

const listHeading = (page: Page) => page.getByRole("heading", { level: 1, name: "Mijn taken" });
const bar = (page: Page) => page.getByRole("status");
const card = (page: Page, number: number) =>
  page.getByRole("link").filter({ hasText: `#${number}` });

/** The number of bytes is irrelevant; this waits until the phone holds a copy. */
async function waitForSavedCopy(page: Page): Promise<void> {
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            const open = indexedDB.open("planning-offline");
            open.onsuccess = () => {
              const database = open.result;
              if (!database.objectStoreNames.contains("tasks")) return resolve(0);
              const count = database.transaction("tasks").objectStore("tasks").count();
              count.onsuccess = () => {
                database.close();
                resolve(count.result);
              };
            };
          }),
      ),
    )
    .toBe(1);
}

/** Signs in and opens "Mijn taken", so that the phone holds the copy and the shell. */
async function openWithConnection(page: Page, user: TestUser): Promise<void> {
  await signInAs(page, user);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.reload();
  await expect(listHeading(page)).toBeVisible();
  await waitForSavedCopy(page);
}

/** The app opened again without a connection. */
async function openOffline(page: Page, context: BrowserContext, address = "/my-tasks") {
  await context.setOffline(true);
  await page.goto(address);
}

async function scan(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, html: nodes[0]?.html }))).toEqual([]);
}

/** Nothing sticks out of the screen: no need to zoom or to scroll sideways. */
async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test("US-40 AC-1, AC-2, AC-6, AC-7, US-42 AC-1: the tasks of today can be read without a connection", async ({
  page,
  context,
  kevin,
  token,
}) => {
  const { assigned, pickedUp, tomorrow } = await makeTasks(kevin, token);
  await openWithConnection(page, kevin);
  const cards = page.locator("main a").filter({ hasText: "#" });
  const onlineOrder = (await cards.allInnerTexts())
    .map((text) => Number(/#(\d+)/.exec(text)![1]))
    .filter((number) => number !== tomorrow);
  await card(page, assigned).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${token} klant`);
  // Only what is on screen: the app keeps the previous page hidden after a navigation.
  const blocks = visible(page.locator("main section"));
  const onlineBlocks = await blocks.allInnerTexts();

  await openOffline(page, context);

  await expect(listHeading(page)).toBeVisible();
  await expect(bar(page)).toContainText(/Offline · bijgewerkt vandaag om \d\d:\d\d/);
  expect((await cards.allInnerTexts()).map((text) => Number(/#(\d+)/.exec(text)![1]))).toEqual(
    onlineOrder,
  );
  expect(onlineOrder).toEqual([pickedUp, assigned]);
  await expectNoSidewaysScroll(page);
  await scan(page);

  await card(page, assigned).click();
  await expect(page).toHaveURL(`/offline#/taak/${assigned}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(page.getByText(`Taak #${assigned}`)).toBeVisible();
  expect(await blocks.allInnerTexts()).toEqual(onlineBlocks);
  await expect(page.getByRole("link", { name: /Open in kaarten/ })).toHaveAttribute(
    "href",
    /^https:\/\/www\.google\.com\/maps\/search\//,
  );
  await expectNoSidewaysScroll(page);
  await scan(page);
});

test("US-40 AC-4: what is not saved gives a message of the app, not an error of the browser", async ({
  page,
  context,
  kevin,
  token,
}) => {
  const { assigned, tomorrow } = await makeTasks(kevin, token);
  await openWithConnection(page, kevin);

  // On a page that is already open: the tap on the tab cannot load anything.
  await context.setOffline(true);
  await page.getByRole("link", { name: "Afgewerkt" }).click();
  await expect(page).toHaveURL("/offline#/afgewerkt");
  await expect(
    page.getByRole("heading", { name: "Niet beschikbaar zonder verbinding" }),
  ).toBeVisible();
  await scan(page);

  await page.goto(`/my-tasks/${tomorrow}`);
  await expect(
    page.getByRole("heading", { name: "Deze taak is niet beschikbaar zonder verbinding." }),
  ).toBeVisible();
  await scan(page);
  await page.getByRole("link", { name: "Terug naar mijn taken" }).click();
  await expect(card(page, assigned)).toBeVisible();

  // The form to complete a task needs a connection; the task itself can be read.
  await page.goto(`/my-tasks/${assigned}/complete`);
  await expect(page).toHaveURL(`/offline#/taak/${assigned}`);
  await expect(page.getByText(`Taak #${assigned}`)).toBeVisible();
});

test("US-40 AC-5: with nothing saved yet, the phone says to open the app once with a connection", async ({
  page,
  context,
  kevin,
}) => {
  // The connection drops right after signing in: no copy ever arrives.
  await context.route(SNAPSHOT, (route) => route.abort());
  await signInAs(page, kevin);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  await openOffline(page, context);

  await expect(
    page.getByRole("heading", { name: "Er staan nog geen taken op deze gsm." }),
  ).toBeVisible();
  await expect(page.getByText(/Open de app een keer met verbinding/)).toBeVisible();
  await scan(page);
});

test("US-41 AC-5: when updating fails, the saved tasks stay usable with the same time", async ({
  page,
  context,
  kevin,
  token,
  browserName,
}) => {
  test.skip(
    browserName === "webkit",
    "Playwright's WebKit does not route requests of a page that a service worker controls",
  );
  const { assigned } = await makeTasks(kevin, token);
  await openWithConnection(page, kevin);
  await context.route(SNAPSHOT, (route) =>
    route.fulfill({ status: 503, json: { error: "retry" } }),
  );

  await page.goto(`/my-tasks/${assigned}`);
  await expect(bar(page)).toContainText(/Bijwerken lukt nu niet · bijgewerkt om \d\d:\d\d/);
  const time = /\d\d:\d\d/.exec(await bar(page).innerText())![0];
  await scan(page);

  await openOffline(page, context);
  await expect(bar(page)).toContainText(`Offline · bijgewerkt vandaag om ${time}`);
  await expect(card(page, assigned)).toBeVisible();
});

test("US-42 AC-2: data of a previous day comes with a warning", async ({
  page,
  context,
  kevin,
  token,
}) => {
  await makeTasks(kevin, token);
  await openWithConnection(page, kevin);

  // The clock is only changed with the app closed. On an open page an update can still be running
  // (the copy of the first load already satisfies `waitForSavedCopy`), and Playwright installs its
  // clock in steps: the page first reads 0 (1970) and then tomorrow. The update would save the copy
  // with that time.
  await page.goto("about:blank");
  await page.clock.setFixedTime(Date.now() + 24 * 60 * 60 * 1000);
  await openOffline(page, context);

  await expect(bar(page)).toContainText(
    /Offline · Deze gegevens zijn van gisteren \d\d:\d\d\..*Maak verbinding of bel kantoor/,
  );
  await scan(page);
});

test("US-42 AC-3, AC-4: the warning goes once the connection is back, without moving the focus", async ({
  page,
  context,
  kevin,
  token,
}) => {
  const { assigned } = await makeTasks(kevin, token);
  await openWithConnection(page, kevin);
  // With a connection and an up to date copy there is nothing to say.
  await expect(bar(page)).toBeEmpty();

  await openOffline(page, context);
  await expect(bar(page)).toContainText("Offline");
  const brand = page.locator("header a");
  await brand.focus();

  await context.setOffline(false);

  await expect(bar(page)).toHaveText("Je bent weer online. Je taken zijn bijgewerkt.");
  await expect(brand).toBeFocused();
  // The server goes first again: a tap on a task opens the real page.
  await card(page, assigned).click();
  await expect(page).toHaveURL(`/my-tasks/${assigned}`);
  await expect(bar(page)).toBeEmpty();
});
