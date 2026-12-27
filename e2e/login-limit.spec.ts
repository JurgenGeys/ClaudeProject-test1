import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { test as base } from "./support/test";
import { countMails, waitForConfirmLinks } from "./support/mailbox";
import { openLoginPage, signIn, expectSignedOutPhone } from "./support/sign-in";
import { TECHNICIAN, TEST_PASSWORD, type TestUser } from "./support/test-users";
import {
  LIMIT_TEST_PREFIX,
  clearAuthAttemptsOf,
  countPasswordResetRowsOf,
  ensureUser,
  removeUser,
} from "./support/users";

/**
 * The limit on signing in and on "wachtwoord vergeten" (ADR-0005, issue #106, BT-21), through the
 * browser and the real Auth server.
 *
 * Every test uses addresses of its own that start with `e2e-limit-`: the clean-up between the
 * other tests (`clearAuthAttempts`) leaves those alone, so a test that runs next to this one cannot
 * reset its counter. All tests here come from one IP address (outside Vercel the address header is
 * ignored on purpose, see `clientIpFromHeader`), so the limit per account and IP address (5) is the
 * one that is hit; the limits per account (20) and per IP address (30) are covered by the database
 * tests, where the rows can be made without 20 or 30 requests to Auth.
 */

const MISMATCH = "Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw.";
const TOO_MANY = "Te veel pogingen. Probeer het over enkele minuten opnieuw.";
const SENT =
  "Als dit e-mailadres bij ons gekend is, krijg je binnen enkele minuten een mail met een link om een nieuw wachtwoord te kiezen.";
const NEW_PASSWORD = "Een-heel-nieuw-wachtwoord-2026";

// One after the other within a project. The desktop and the mobile project still run side by side
// and share the IP bucket of 30 failed sign-ins per 15 minutes, so the failed attempts of this file
// (at most 10 at any moment per project) must not pile up inside one project as well.
const test = base.extend<{ makeUser: () => Promise<TestUser> }>({
  makeUser: async ({}, run, testInfo) => {
    const created: string[] = [];
    await run(async () => {
      const random = Math.random().toString(36).slice(2, 8);
      const user: TestUser = {
        email: `${LIMIT_TEST_PREFIX}${testInfo.project.name}-${Date.now()}-${random}@example.com`,
        fullName: "Lena Limiet",
        role: "technician",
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

test.describe.configure({ mode: "serial" });

/** Next.js has its own role="alert" (route announcer); the message of the form is a status. */
const message = (page: Page) => page.locator("form").getByRole("status");

/**
 * Posts the login form once with this address and password and waits for the answer of the Server
 * Action, so two equal answers in a row cannot be mistaken for one.
 */
async function attempt(page: Page, email: string, password: string): Promise<void> {
  await page.getByLabel("E-mailadres").fill(email);
  await page.getByLabel("Wachtwoord", { exact: true }).fill(password);
  const answered = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" && new URL(response.url()).pathname === "/login",
  );
  await page.getByRole("button", { name: "Aanmelden" }).click();
  await answered;
}

/** Five wrong passwords (each answered "does not match"), then the one that is refused. */
async function exhaust(page: Page, email: string): Promise<string> {
  for (let count = 1; count <= 5; count++) {
    await attempt(page, email, "een-verkeerd-wachtwoord");
    await expect(message(page), `attempt ${count}`).toHaveText(MISMATCH);
  }
  await attempt(page, email, "een-verkeerd-wachtwoord");
  await expect(message(page)).toHaveText(TOO_MANY);
  return (await message(page).textContent()) ?? "";
}

test.describe("limit on signing in", () => {
  test("blocks after five wrong passwords, also for the right one, with the same message for an unknown address", async ({
    page,
    makeUser,
  }) => {
    const user = await makeUser();
    await openLoginPage(page);

    await test.step("five wrong passwords say 'does not match', the sixth says 'te veel pogingen' and gets the focus", async () => {
      const text = await exhaust(page, user.email);
      expect(text).toBe(TOO_MANY);
      await expect(message(page)).toBeFocused();
      // One announcement: a status that has the focus, never an alert as well.
      await expect(page.locator("form").getByRole("alert")).toHaveCount(0);
      await expect(page.getByLabel("E-mailadres")).toHaveValue(user.email);
      await expect(page.getByLabel("Wachtwoord", { exact: true })).toHaveValue("");
      await expect(page.getByRole("button", { name: "Aanmelden" })).toBeEnabled();
      // No time, no counter, and nothing that tells the account exists.
      expect(text).not.toMatch(/\d|account|geblokkeerd/i);
    });

    await test.step("the blocked state passes the accessibility scan", async () => {
      // The button is half transparent while the answer is on its way and fades back in
      // (`transition-all`). A scan during that fade measures a colour that does not stay.
      await expect(page.getByRole("button", { name: "Aanmelden" })).toHaveCSS("opacity", "1");
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      // With the element, so a violation can be traced from the report.
      expect(results.violations.map(({ id, nodes }) => ({ id, html: nodes[0]?.html }))).toEqual([]);
    });

    await test.step("the right password is refused as well, and nothing is signed in", async () => {
      await attempt(page, user.email, TEST_PASSWORD);
      await expect(message(page)).toHaveText(TOO_MANY);
      await expect(message(page)).toBeFocused();
      await expect(page).toHaveURL("/login");
    });

    await test.step("the same message, the same place, for an address that does not exist", async () => {
      const unknown = `${LIMIT_TEST_PREFIX}nobody-${Date.now()}@example.com`;
      try {
        const text = await exhaust(page, unknown);
        expect(text).toBe(TOO_MANY);
      } finally {
        await clearAuthAttemptsOf(unknown);
      }
    });

    await test.step("another account still signs in from the same IP address", async () => {
      await signIn(page, TECHNICIAN);
      await expect(page).toHaveURL("/my-tasks");
      await page.getByRole("button", { name: "Uitloggen" }).click();
      await expectSignedOutPhone(page);
    });

    await test.step("'Wachtwoord vergeten' says exactly what it always says for the blocked address", async () => {
      await page.getByRole("link", { name: "Wachtwoord vergeten?" }).click();
      await expect(page).toHaveURL("/forgot-password");
      await page.locator('form[data-hydrated="true"]:visible').waitFor();
      await page.locator("main:visible").getByLabel("E-mailadres").fill(user.email);
      await page
        .locator("main:visible")
        .getByRole("button", { name: "Stuur mij een link" })
        .click();
      await expect(page.getByRole("status")).toHaveText(SENT);
      await expect(page.getByText(/te veel pogingen/i)).toHaveCount(0);
    });
  });

  test("a new password through the reset link lifts the block (K12), and the user can sign in with it", async ({
    page,
    makeUser,
  }) => {
    const user = await makeUser();
    await openLoginPage(page);
    await exhaust(page, user.email);

    await test.step("asks for a link while blocked, and the screen says what it always says", async () => {
      await page.getByRole("link", { name: "Wachtwoord vergeten?" }).click();
      await expect(page).toHaveURL("/forgot-password");
      await page.locator('form[data-hydrated="true"]:visible').waitFor();
      await page.locator("main:visible").getByLabel("E-mailadres").fill(user.email);
      await page
        .locator("main:visible")
        .getByRole("button", { name: "Stuur mij een link" })
        .click();
      await expect(page.getByRole("status")).toHaveText(SENT);
    });

    await test.step("chooses a new password through the mail", async () => {
      const [link] = await waitForConfirmLinks(user.email, 1);
      await page.goto(link);
      await page.getByRole("button", { name: "Wachtwoord instellen" }).click();
      await expect(page).toHaveURL(/\/set-password\?mode=reset$/);
      await page.locator('form[data-hydrated="true"]:visible').waitFor();
      await page.getByLabel("Nieuw wachtwoord", { exact: true }).fill(NEW_PASSWORD);
      await page.getByLabel("Herhaal wachtwoord").fill(NEW_PASSWORD);
      await page.getByRole("button", { name: "Wachtwoord bewaren" }).click();
      await expect(page).toHaveURL("/my-tasks");
      await page.getByRole("button", { name: "Uitloggen" }).click();
      await expectSignedOutPhone(page);
    });

    await test.step("signing in with the new password works at once, from the same IP address", async () => {
      await signIn(page, user, NEW_PASSWORD);
      await expect(page).toHaveURL("/my-tasks");
    });
  });
});

test.describe("limit on 'wachtwoord vergeten'", () => {
  test("shows the same answer every time, but asks for no more than three mails per hour for one address", async ({
    page,
    makeUser,
  }) => {
    const user = await makeUser();
    await page.goto("/forgot-password");
    await page.locator('form[data-hydrated="true"]:visible').waitFor();

    for (let request = 1; request <= 4; request++) {
      // Auth itself wants a pause between two mails for one address; wait it out, so the only
      // reason a mail can be missing is the limit of the application.
      await page.waitForTimeout(1500);
      await page.locator("main:visible").getByLabel("E-mailadres").fill(user.email);
      await page
        .locator("main:visible")
        .getByRole("button", { name: "Stuur mij een link" })
        .click();
      await expect(page.getByRole("status"), `request ${request}`).toHaveText(SENT);
      await expect(page.getByText(/te veel pogingen/i)).toHaveCount(0);
      // The confirmation replaces the form; go back to the empty form for the next request.
      if (request < 4) {
        await page.goto("/forgot-password");
        await page.locator('form[data-hydrated="true"]:visible').waitFor();
      }
    }

    await expect.poll(() => countMails(user.email), { timeout: 30_000 }).toBe(3);
    // The fourth request was answered like the others but asked for no mail; give it time to show.
    await page.waitForTimeout(3000);
    expect(await countMails(user.email)).toBe(3);
    // The counter agrees: three requests were allowed and the fourth was refused (and not kept).
    // Without this, three mails could also be the result of the own pause of Auth between two
    // mails, and the test would be green without the limit of the application doing anything.
    expect(await countPasswordResetRowsOf(user.email)).toBe(3);
  });
});
