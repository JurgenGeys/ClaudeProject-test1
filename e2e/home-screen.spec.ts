import AxeBuilder from "@axe-core/playwright";
import type { BrowserContext, Page } from "@playwright/test";

import { signInAs } from "./support/sign-in";
import { TECHNICIAN } from "./support/test-users";
import { expect, test } from "./support/test";

/** The way to the home screen: the hint on T1 and the explanation T6 (BT-O07, design offline 5.7). */

/** Makes the browser look like Safari on an iPhone, outside the app on the home screen. */
function actAsSafariOnIphone(context: BrowserContext) {
  return context.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "standalone", {
      configurable: true,
      get: () => false,
    });
  });
}

async function scan(page: Page): Promise<void> {
  // Colours are judged at rest (see `accessibility.spec.ts`).
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, html: nodes[0]?.html }))).toEqual([]);
}

/** What the app keeps in this browser. */
function keptOnDevice(page: Page) {
  return page.evaluate(async () => ({
    workers: (await navigator.serviceWorker.getRegistrations()).length,
    databases: (await indexedDB.databases()).map((database) => database.name),
    caches: await caches.keys(),
  }));
}

const tasksHeading = (page: Page) => page.getByRole("heading", { level: 1, name: "Mijn taken" });
const explanationHeading = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Werken zonder verbinding" });
const banner = (page: Page) => page.getByRole("link", { name: /Werk je soms zonder bereik\?/ });
const footerLink = (page: Page) => page.getByRole("link", { name: "Werken zonder verbinding" });
const notNow = (page: Page) => page.getByRole("button", { name: "Niet nu" });

test("US-48 AC-3: Safari on an iPhone explains how to put the app on the home screen", async ({
  page,
  context,
  isMobile,
}) => {
  test.skip(!isMobile, "The home screen is about the phone");
  await actAsSafariOnIphone(context);
  await signInAs(page, TECHNICIAN);

  await expect(banner(page)).toBeVisible();
  await scan(page);
  await banner(page).click();

  await expect(explanationHeading(page)).toBeVisible();
  await expect(page.getByText("Zet op beginscherm", { exact: true })).toBeVisible();
  await expect(page.getByText("meld je daar opnieuw aan")).toBeVisible();
  await scan(page);
  await page.getByRole("link", { name: "Terug naar mijn taken" }).click();
  await expect(tasksHeading(page)).toBeVisible();
});

test("US-48 AC-4: Safari on an iPhone keeps nothing and the explanation stays within reach", async ({
  page,
  context,
  isMobile,
}) => {
  test.skip(!isMobile, "The home screen is about the phone");
  await actAsSafariOnIphone(context);
  await signInAs(page, TECHNICIAN);
  // The banner shows that the page is running; a second visit gives a worker the chance to appear.
  await expect(banner(page)).toBeVisible();
  await page.reload();
  await expect(banner(page)).toBeVisible();

  await footerLink(page).click();
  await expect(explanationHeading(page)).toBeVisible();
  await expect(
    page.getByText("In Safari werkt de planning gewoon met verbinding, maar niet zonder."),
  ).toBeVisible();

  expect(await keptOnDevice(page)).toEqual({ workers: 0, databases: [], caches: [] });
});

test("Android gets a tip that stays away after 'Niet nu'", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Only this project is an Android phone");
  await signInAs(page, TECHNICIAN);

  await expect(notNow(page)).toBeVisible();
  await scan(page);
  await page.getByRole("link", { name: "Hoe?" }).click();
  await expect(explanationHeading(page)).toBeVisible();
  await expect(page.getByText("App installeren")).toBeVisible();
  await scan(page);

  await page.getByRole("link", { name: "Terug naar mijn taken" }).click();
  await notNow(page).click();
  await expect(notNow(page)).toBeHidden();
  await page.reload();
  await expect(footerLink(page)).toBeVisible();
  // The tip would come after asking the phone; give that the time of the worker taking over.
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await expect(notNow(page)).toBeHidden();
});

test("a laptop gets no hint, only the link to both explanations", async ({ page, isMobile }) => {
  test.skip(isMobile, "About a laptop");
  await signInAs(page, TECHNICIAN);

  await expect(footerLink(page)).toBeVisible();
  await footerLink(page).click();

  await expect(page.getByRole("heading", { level: 2, name: "iPhone" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Android" })).toBeVisible();
  await expect(banner(page)).toBeHidden();
  await expect(notNow(page)).toBeHidden();
  await scan(page);
});
