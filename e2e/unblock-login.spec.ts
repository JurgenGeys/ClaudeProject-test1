import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

import { test as base } from "./support/test";
import { signIn } from "./support/sign-in";
import { BACKOFFICE, TECHNICIAN, type TestUser } from "./support/test-users";
import {
  LIMIT_TEST_PREFIX,
  blockLoginOf,
  clearAuthAttemptsOf,
  countAttemptsOf,
  ensureUser,
  readProfileId,
  removeUser,
  setProfileActive,
} from "./support/users";
import { PROBLEM } from "./support/problem";

/**
 * Lifting a block on signing in (ADR-0005, BT-22), through the browser and the real Auth server:
 * the backoffice sees who is blocked on B7, lifts the block in a dialog, and the person can sign
 * in again. A block is made with `blockLoginOf` (five failed attempts in the counter, exactly what
 * five wrong passwords leave behind), then a real sign-in with the right password proves that it
 * holds. Every user is of this test only and has an address with the prefix `e2e-limit-`, so the
 * clean-up between other tests (`clearAuthAttempts`) cannot remove the block under our feet.
 */

const TOO_MANY = "Te veel pogingen. Probeer het over enkele minuten opnieuw.";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const MINUTE = 60_000;

type Maker = (role: "technician" | "backoffice", fullName: string) => Promise<TestUser>;

const test = base.extend<{ makeUser: Maker }>({
  makeUser: async ({}, run, testInfo) => {
    const created: string[] = [];
    await run(async (role, fullName) => {
      const random = Math.random().toString(36).slice(2, 8);
      const user: TestUser = {
        email: `${LIMIT_TEST_PREFIX}unblock-${testInfo.project.name}-${Date.now()}-${random}@example.com`,
        fullName,
        role,
      };
      created.push(user.email);
      await ensureUser(user);
      return user;
    });
    for (const email of created) {
      await clearAuthAttemptsOf(email);
      await removeUser(email);
    }
  },
});

const rowOf = (page: Page, email: string) => page.getByRole("row", { name: new RegExp(email) });

/** The end of a block that starts with attempts at `attemptedAt`, as B7 shows it (Belgian time, rounded up). */
function expectedLabel(attemptedAt: Date): string {
  const end = new Date(Math.ceil((attemptedAt.getTime() + 15 * MINUTE) / MINUTE) * MINUTE);
  const time = new Intl.DateTimeFormat("nl-BE", {
    timeZone: "Europe/Brussels",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(end);
  return `Aanmelden geblokkeerd tot ${time}`;
}

/** A block that is well inside its 15 minutes, whatever the minute of the clock is. */
const recentAttempt = () => new Date(Date.now() - MINUTE);

async function signInAsBackoffice(page: Page): Promise<void> {
  await signIn(page, BACKOFFICE);
  await expect(page).toHaveURL("/tasks");
}

/** Clicks the trigger until the dialog is open (a click before hydration does nothing). */
async function openDialogFor(page: Page, trigger: Locator, dialogName: string): Promise<Locator> {
  const dialog = page.getByRole("dialog", { name: dialogName });
  await expect(async () => {
    if (!(await dialog.isVisible())) {
      await trigger.click();
    }
    await expect(dialog).toBeVisible({ timeout: 2_000 });
  }).toPass();
  return dialog;
}

/** Waits until nothing is moving any more (dialogs zoom in), so colours are measured at rest. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    );
  });
}

async function expectNoViolations(page: Page, where: string): Promise<void> {
  await settle(page);
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(
    results.violations.map((violation) => `${violation.id}: ${violation.help}`),
    where,
  ).toEqual([]);
}

/** A person who tries to sign in with the right password: the answer is the message of the form. */
async function expectRefusedAsTooMany(page: Page, user: TestUser): Promise<void> {
  await signIn(page, user);
  await expect(page.locator("form").getByRole("status")).toHaveText(TOO_MANY);
  await expect(page).toHaveURL("/login");
}

test.describe("lifting a block on signing in", () => {
  // Several sign-ins and page loads per test: more than the default 30 seconds on a slow runner.
  test.setTimeout(90_000);

  test("backoffice lifts the block of a technician: label and button go, he can sign in again", async ({
    page,
    browser,
    baseURL,
    makeUser,
  }) => {
    const technician = await makeUser("technician", "Kevin Geblokkeerd");
    const attemptedAt = recentAttempt();
    await blockLoginOf(technician.email, attemptedAt);

    const technicianContext = await browser.newContext({ baseURL });
    const technicianPage = await technicianContext.newPage();
    try {
      await test.step("the block holds: even the right password is refused", async () => {
        await expectRefusedAsTooMany(technicianPage, technician);
      });

      await signInAsBackoffice(page);
      await page.goto("/technicians");
      const row = rowOf(page, technician.email);

      await test.step("B7 shows the label with the time, and the button, on his row only", async () => {
        await expect(row.getByText(expectedLabel(attemptedAt))).toBeVisible();
        await expect(row.getByText("Actief", { exact: true })).toBeVisible();
        const buttons = row.getByRole("button");
        await expect(buttons.first()).toHaveAccessibleName(
          "Blokkering opheffen: Kevin Geblokkeerd",
        );
        // Nothing about IP addresses or numbers of attempts on the page.
        await expect(page.locator("body")).not.toContainText(/\bIP\b|pogingen/i);
      });

      await test.step("the dialog explains, starts on Annuleren and Annuleren changes nothing", async () => {
        const dialog = await openDialogFor(
          page,
          row.getByRole("button", { name: "Blokkering opheffen: Kevin Geblokkeerd" }),
          "Blokkering van Kevin Geblokkeerd opheffen?",
        );
        await expect(dialog).toContainText(
          `Er werd te vaak een verkeerd wachtwoord ingegeven voor ${technician.email}. Daarom kan dit account zich tot ${expectedLabel(attemptedAt).slice(-5)} niet aanmelden.`,
        );
        await expect(dialog).toContainText("dat Kevin het zelf was");
        await expect(dialog.getByRole("button", { name: "Annuleren" })).toBeFocused();
        await expect(dialog.getByRole("button", { name: "Close" })).toHaveCount(0);
        await dialog.getByRole("button", { name: "Annuleren" }).click();
        await expect(dialog).toBeHidden();
        // The focus returns to the button that opened the dialog.
        await expect(
          row.getByRole("button", { name: "Blokkering opheffen: Kevin Geblokkeerd" }),
        ).toBeFocused();
        expect(await countAttemptsOf(technician.email)).toBe(5);
      });

      await test.step("Escape closes the dialog as well", async () => {
        const dialog = await openDialogFor(
          page,
          row.getByRole("button", { name: "Blokkering opheffen: Kevin Geblokkeerd" }),
          "Blokkering van Kevin Geblokkeerd opheffen?",
        );
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        expect(await countAttemptsOf(technician.email)).toBe(5);
      });

      await test.step("the blocked state and the dialog pass the accessibility scan", async () => {
        await expectNoViolations(page, "B7 with a blocked technician");
        const dialog = await openDialogFor(
          page,
          row.getByRole("button", { name: "Blokkering opheffen: Kevin Geblokkeerd" }),
          "Blokkering van Kevin Geblokkeerd opheffen?",
        );
        await expectNoViolations(page, "dialog Blokkering opheffen");
        await page.keyboard.press("Escape");
        // Wait until it is gone: a dialog that is still closing counts as open for the next step.
        await expect(dialog).toBeHidden();
      });

      await test.step("confirming lifts the block: confirmation, no label, no button, clean address", async () => {
        const dialog = await openDialogFor(
          page,
          row.getByRole("button", { name: "Blokkering opheffen: Kevin Geblokkeerd" }),
          "Blokkering van Kevin Geblokkeerd opheffen?",
        );
        await dialog.getByRole("button", { name: "Blokkering opheffen" }).click();

        await expect(dialog).toBeHidden();
        await expect(page.getByRole("status").filter({ hasText: /opgeheven/ })).toHaveText(
          "De blokkering van Kevin Geblokkeerd is opgeheven. Hij kan zich meteen opnieuw aanmelden.",
        );
        await expect(row.getByText(/Aanmelden geblokkeerd/)).toHaveCount(0);
        await expect(row.getByRole("button", { name: /Blokkering/ })).toHaveCount(0);
        // The parameter that asked for the message is gone, so a reload does not repeat it.
        await expect(page).toHaveURL(/\/technicians$/);
        await expectNoViolations(page, "B7 after lifting");
        // The rows are lifted, not removed (#144): they no longer count for the account.
        expect(await countAttemptsOf(technician.email, "counting")).toBe(0);
        expect(await countAttemptsOf(technician.email, "lifted")).toBe(5);
      });

      await test.step("a reload shows no message and no block", async () => {
        await page.reload();
        await expect(page.getByRole("heading", { level: 1, name: "Techniekers" })).toBeVisible();
        await expect(page.getByText(/is opgeheven/)).toHaveCount(0);
        await expect(rowOf(page, technician.email).getByText(/Aanmelden geblokkeerd/)).toHaveCount(
          0,
        );
      });

      await test.step("he signs in again at once", async () => {
        await signIn(technicianPage, technician);
        await expect(technicianPage).toHaveURL("/my-tasks");
      });
    } finally {
      await technicianContext.close();
    }
  });

  test("backoffice lifts the block of a colleague in the block Kantoor", async ({
    page,
    browser,
    baseURL,
    makeUser,
  }) => {
    const colleague = await makeUser("backoffice", "Marc Kantoor");
    const attemptedAt = recentAttempt();
    await blockLoginOf(colleague.email, attemptedAt);

    const colleagueContext = await browser.newContext({ baseURL });
    const colleaguePage = await colleagueContext.newPage();
    try {
      await expectRefusedAsTooMany(colleaguePage, colleague);

      await signInAsBackoffice(page);
      await page.goto("/technicians");

      const office = page.getByRole("region", { name: "Kantoor" });
      await test.step("Kantoor lists the colleagues, read-only, with himself marked", async () => {
        await expect(
          office.getByText("Collega's van kantoor. Toevoegen of uitschakelen doet je IT-partner."),
        ).toBeVisible();
        await expect(office.getByRole("row", { name: new RegExp(BACKOFFICE.email) })).toContainText(
          "Sofie Peeters (jij)",
        );
        // No other action than lifting a block.
        for (const button of await office.getByRole("button").all()) {
          await expect(button).toHaveAccessibleName(/^Blokkering opheffen: /);
        }
      });

      const row = office.getByRole("row", { name: new RegExp(colleague.email) });
      await test.step("the colleague has the label and the button", async () => {
        await expect(row.getByText(expectedLabel(attemptedAt))).toBeVisible();
        await expect(
          row.getByRole("button", { name: "Blokkering opheffen: Marc Kantoor" }),
        ).toBeVisible();
        await expectNoViolations(page, "B7 with a blocked colleague");
      });

      await test.step("lifting works", async () => {
        const dialog = await openDialogFor(
          page,
          row.getByRole("button", { name: "Blokkering opheffen: Marc Kantoor" }),
          "Blokkering van Marc Kantoor opheffen?",
        );
        await dialog.getByRole("button", { name: "Blokkering opheffen" }).click();
        await expect(dialog).toBeHidden();
        await expect(page.getByRole("status").filter({ hasText: /opgeheven/ })).toHaveText(
          "De blokkering van Marc Kantoor is opgeheven. Hij kan zich meteen opnieuw aanmelden.",
        );
        await expect(row.getByText(/Aanmelden geblokkeerd/)).toHaveCount(0);
      });

      await test.step("he signs in again at once", async () => {
        await signIn(colleaguePage, colleague);
        await expect(colleaguePage).toHaveURL("/tasks");
      });
    } finally {
      await colleagueContext.close();
    }
  });

  test("the block ended by itself while the dialog was open: the answer is the same", async ({
    page,
    makeUser,
  }) => {
    const technician = await makeUser("technician", "Lena Vervallen");
    await blockLoginOf(technician.email, recentAttempt());
    await signInAsBackoffice(page);
    await page.goto("/technicians");
    const row = rowOf(page, technician.email);
    const dialog = await openDialogFor(
      page,
      row.getByRole("button", { name: "Blokkering opheffen: Lena Vervallen" }),
      "Blokkering van Lena Vervallen opheffen?",
    );
    // The rows are gone (as when the 15 minutes passed and they were cleaned up).
    await clearAuthAttemptsOf(technician.email);
    await dialog.getByRole("button", { name: "Blokkering opheffen" }).click();

    await expect(page.getByRole("status").filter({ hasText: /opgeheven/ })).toHaveText(
      "De blokkering van Lena Vervallen is opgeheven. Hij kan zich meteen opnieuw aanmelden.",
    );
  });

  test("an account that was switched off while the dialog was open gets a clear message and can reload", async ({
    page,
    makeUser,
  }) => {
    const technician = await makeUser("technician", "Bert Uitgeschakeld");
    await blockLoginOf(technician.email, recentAttempt());
    await signInAsBackoffice(page);
    await page.goto("/technicians");
    const row = rowOf(page, technician.email);
    const dialog = await openDialogFor(
      page,
      row.getByRole("button", { name: "Blokkering opheffen: Bert Uitgeschakeld" }),
      "Blokkering van Bert Uitgeschakeld opheffen?",
    );
    await setProfileActive(technician.email, false);
    await dialog.getByRole("button", { name: "Blokkering opheffen" }).click();

    await test.step("the dialog stays open with the message, which has the focus", async () => {
      const alert = dialog.locator(PROBLEM);
      await expect(alert).toContainText(
        "Deze gebruiker is niet (meer) actief. Laad de pagina opnieuw.",
      );
      await expect(alert).toBeFocused();
      await expect(dialog).toBeVisible();
      await expectNoViolations(page, "dialog Blokkering opheffen, refused");
      // Nothing was removed.
      expect(await countAttemptsOf(technician.email)).toBe(5);
    });

    await test.step("'Pagina herladen' closes the dialog and shows the account as switched off, without a block", async () => {
      await dialog.getByRole("button", { name: "Pagina herladen" }).click();
      await expect(dialog).toBeHidden();
      await expect(row.getByText("Uitgeschakeld", { exact: true })).toBeVisible();
      await expect(row.getByText(/Aanmelden geblokkeerd/)).toHaveCount(0);
      await expect(row.getByRole("button", { name: /Blokkering/ })).toHaveCount(0);
    });
  });

  test("an account that is switched off gets no label and no button", async ({
    page,
    makeUser,
  }) => {
    const technician = await makeUser("technician", "Dirk Uit");
    await setProfileActive(technician.email, false);
    await blockLoginOf(technician.email, recentAttempt());
    await signInAsBackoffice(page);
    await page.goto("/technicians");
    const row = rowOf(page, technician.email);
    await expect(row.getByText("Uitgeschakeld", { exact: true })).toBeVisible();
    await expect(row.getByText(/Aanmelden geblokkeerd/)).toHaveCount(0);
    await expect(row.getByRole("button", { name: /Blokkering/ })).toHaveCount(0);
  });

  test("a technician does not see the button, and cannot lift a block with the action either", async ({
    page,
    makeUser,
  }) => {
    const colleague = await makeUser("technician", "Els Collega");
    await blockLoginOf(colleague.email, recentAttempt());
    const targetId = await readProfileId(colleague.email);

    await signIn(page, TECHNICIAN);
    await expect(page).toHaveURL("/my-tasks");
    await page.goto("/technicians");
    await expect(
      page.getByRole("heading", { level: 1, name: "Deze pagina is niet voor jou bedoeld" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Blokkering/ })).toHaveCount(0);
    await expect(page.getByText(/Aanmelden geblokkeerd/)).toHaveCount(0);
    // The id of the other profile is nowhere on the page.
    expect(await page.content()).not.toContain(targetId);
    // The refusal of the action itself, for every state of a caller, is in `authorization-matrix.spec.ts`.
    expect(await countAttemptsOf(colleague.email)).toBe(5);
  });
});
