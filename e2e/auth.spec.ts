import { expect, type Page } from "@playwright/test";

import { test } from "./support/test";
import { openLoginPage, signIn } from "./support/sign-in";
import {
  BACKOFFICE,
  BANNED_TECHNICIAN,
  INACTIVE_TECHNICIAN,
  TECHNICIAN,
  TEST_PASSWORD,
  type TestUser,
} from "./support/test-users";
import { ensureUser, isAuthBlocked, setProfileActive } from "./support/users";

// Next.js has its own role="alert" (route announcer); the login message is a status, so look inside the form.
const formMessage = (page: Page) => page.locator("form").getByRole("status");

const MISMATCH = "Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw.";
const DISABLED = "Je account is uitgeschakeld. Neem contact op met kantoor.";
const NOT_FOR_YOU = "Deze pagina is niet voor jou bedoeld";

// Every sign-in counts towards the rate limit of the local Auth server (30 per 5 minutes per
// IP), and both projects (desktop and mobile) run this file. Tests therefore sign in once and
// check several things in that session.

test.describe("sign in", () => {
  test("backoffice lands on the task overview, is kept out of technician pages and can sign out", async ({
    page,
  }) => {
    await signIn(page, BACKOFFICE);
    await expect(page).toHaveURL("/tasks");
    await expect(page.getByRole("heading", { level: 1, name: "Taken" })).toBeVisible();
    await expect(page.getByText(BACKOFFICE.fullName)).toBeVisible();
    const menu = page.getByRole("navigation", { name: "Hoofdmenu" });
    await expect(menu.getByRole("link", { name: "Taken" })).toHaveAttribute("aria-current", "page");
    await expect(menu.getByRole("link", { name: "Klanten" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Techniekers" })).toBeVisible();

    await test.step("a technician page says it is not meant for this user", async () => {
      await page.goto("/my-tasks");
      await expect(page.getByRole("heading", { level: 1, name: NOT_FOR_YOU })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Mijn taken" })).toHaveCount(0);
      await page.getByRole("link", { name: "Naar de taken" }).click();
      await expect(page).toHaveURL("/tasks");
      await expect(page.getByRole("heading", { level: 1, name: "Taken" })).toBeVisible();
      await page.waitForLoadState("networkidle");
    });

    await test.step("the start page and the login page lead back to the own start page", async () => {
      await page.goto("/");
      await expect(page).toHaveURL("/tasks");
      await page.goto("/login");
      await expect(page).toHaveURL("/tasks");
    });

    await test.step("an address that does not exist shows the Dutch 404 page", async () => {
      await page.goto("/bestaat-niet");
      await expect(
        page.getByRole("heading", { level: 1, name: "Deze pagina bestaat (nog) niet" }),
      ).toBeVisible();
      await page.getByRole("link", { name: "Naar de startpagina" }).click();
      await expect(page).toHaveURL("/tasks");
    });

    await test.step("signing out ends the session", async () => {
      await page.getByRole("button", { name: "Uitloggen" }).click();
      await expect(page).toHaveURL("/login");
      await page.goto("/tasks");
      await expect(page).toHaveURL("/login");
    });
  });

  test("technician lands on Mijn taken and is kept out of backoffice pages", async ({ page }) => {
    await signIn(page, TECHNICIAN);
    await expect(page).toHaveURL("/my-tasks");
    await expect(page.getByRole("heading", { level: 1, name: "Mijn taken" })).toBeVisible();
    await expect(page.getByText(TECHNICIAN.fullName)).toBeVisible();
    // A technician has no menu, only the name and "Uitloggen".
    await expect(page.getByRole("navigation", { name: "Hoofdmenu" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Uitloggen" })).toBeVisible();

    await test.step("a backoffice page says it is not meant for this user", async () => {
      await page.goto("/tasks");
      await expect(page.getByRole("heading", { level: 1, name: NOT_FOR_YOU })).toBeVisible();
      // The header follows the signed-in user: still no menu of the backoffice.
      await expect(page.getByRole("navigation", { name: "Hoofdmenu" })).toHaveCount(0);
      await page.getByRole("link", { name: "Naar mijn taken" }).click();
      await expect(page).toHaveURL("/my-tasks");
      await expect(page.getByRole("heading", { level: 1, name: "Mijn taken" })).toBeVisible();
      await page.waitForLoadState("networkidle");
    });

    await test.step("the start page leads to Mijn taken", async () => {
      await page.goto("/");
      await expect(page).toHaveURL("/my-tasks");
    });
  });

  test("wrong credentials give one message, whether the address exists or not", async ({
    page,
  }) => {
    await signIn(page, TECHNICIAN, "een-verkeerd-wachtwoord");
    await expect(formMessage(page)).toHaveText(MISMATCH);
    await expect(page).toHaveURL("/login");
    // The address stays in the form; the password does not.
    await expect(page.getByLabel("E-mailadres")).toHaveValue(TECHNICIAN.email);
    await expect(page.getByLabel("Wachtwoord", { exact: true })).toHaveValue("");

    await signIn(page, { email: "bestaat-niet@example.com" });
    await expect(formMessage(page)).toHaveText(MISMATCH);
    await expect(page).toHaveURL("/login");
  });

  test("empty fields are reported next to the fields", async ({ page }) => {
    await openLoginPage(page);
    await page.getByRole("button", { name: "Aanmelden" }).click();

    await expect(formMessage(page)).toHaveText("Vul de 2 gemarkeerde velden in.");
    await expect(page.getByLabel("E-mailadres")).toHaveAccessibleDescription(
      "Vul je e-mailadres in.",
    );
    await expect(page.getByLabel("Wachtwoord", { exact: true })).toHaveAccessibleDescription(
      "Vul je wachtwoord in.",
    );
    await expect(page).toHaveURL("/login");
  });

  test("the form works with the keyboard alone", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard navigation is a desktop concern");
    await openLoginPage(page);
    await page.getByLabel("E-mailadres").focus();
    await page.keyboard.type(TECHNICIAN.email);
    await page.keyboard.press("Tab");
    await page.keyboard.type(TEST_PASSWORD);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/my-tasks");
  });
});

test.describe("disabled accounts", () => {
  test("a deactivated profile is refused with the general message, and Auth is blocked as well", async ({
    page,
  }, testInfo) => {
    // Own user per project: signing in with a switched-off technician sets his block in Auth
    // when it was missing (issue #62), and the two projects run in parallel.
    const user: TestUser = {
      email: `e2e-switched-off-${testInfo.project.name}@example.com`,
      fullName: INACTIVE_TECHNICIAN.fullName,
      role: "technician",
      isActive: false,
    };
    await ensureUser(user);
    expect(await isAuthBlocked(user.email)).toBe(false);

    await signIn(page, user);
    await expect(formMessage(page)).toHaveText(MISMATCH);
    await expect(page).toHaveURL("/login");
    // No session was left behind.
    await page.goto("/my-tasks");
    await expect(page).toHaveURL("/login");
    // Auth agrees with the profile again (the repair runs after the answer, so poll).
    await expect.poll(() => isAuthBlocked(user.email)).toBe(true);
  });

  test("an active technician who is still blocked in Auth is let in at the next attempt (issue #62)", async ({
    page,
  }, testInfo) => {
    // The state that a failed compensation can leave: active in the application, blocked in Auth.
    const user: TestUser = {
      email: `e2e-leftover-block-${testInfo.project.name}@example.com`,
      fullName: "Jef Maes",
      role: "technician",
      banned: true,
    };
    await ensureUser(user);
    expect(await isAuthBlocked(user.email)).toBe(true);

    // Nothing shows on the screen: the first attempt gets the general message, like any block.
    await signIn(page, user);
    await expect(formMessage(page)).toHaveText(MISMATCH);
    await expect(page).toHaveURL("/login");
    // The repair runs after the answer, so poll.
    await expect.poll(() => isAuthBlocked(user.email)).toBe(false);

    await signIn(page, user);
    await expect(page).toHaveURL("/my-tasks");
  });

  test("Auth reports a block before it checks the password: a wrong password on a leftover block gets the same message and the block is still corrected (issue #62)", async ({
    page,
  }, testInfo) => {
    // Documents what GoTrue really does (the code comment in `login/actions.ts` refers here):
    // `user_banned` comes before the password check, so an e-mail address alone reaches the
    // repair. The visitor must not notice: same message as for any wrong password, and the
    // repair runs after the response.
    const user: TestUser = {
      email: `e2e-leftover-block-wrong-pw-${testInfo.project.name}@example.com`,
      fullName: "Lies Maes",
      role: "technician",
      banned: true,
    };
    await ensureUser(user);
    expect(await isAuthBlocked(user.email)).toBe(true);

    await signIn(page, user, "een-verkeerd-wachtwoord");
    await expect(formMessage(page)).toHaveText(MISMATCH);
    await expect(page).toHaveURL("/login");

    // The repair runs after the answer, so give it a moment.
    await expect.poll(() => isAuthBlocked(user.email)).toBe(false);

    // Still the general message for the wrong password, and the right one now signs in.
    await signIn(page, user, "een-verkeerd-wachtwoord");
    await expect(formMessage(page)).toHaveText(MISMATCH);
    await signIn(page, user);
    await expect(page).toHaveURL("/my-tasks");
  });

  test("a blocked account gets the general message, with a wrong and with the right password", async ({
    page,
  }) => {
    await signIn(page, BANNED_TECHNICIAN, "een-verkeerd-wachtwoord");
    await expect(formMessage(page)).toHaveText(MISMATCH);
    await expect(page).toHaveURL("/login");

    await signIn(page, BANNED_TECHNICIAN);
    await expect(formMessage(page)).toHaveText(MISMATCH);
    await expect(page).toHaveURL("/login");
  });

  test("a signed-in user who gets deactivated is signed out at the next request", async ({
    page,
  }, testInfo) => {
    // Own user per project: the two projects run in parallel and one flips the profile.
    const user: TestUser = {
      email: `e2e-midsession-${testInfo.project.name}@example.com`,
      fullName: "Wim Janssens",
      role: "technician",
    };
    await ensureUser(user);

    await signIn(page, user);
    await expect(page).toHaveURL("/my-tasks");
    // No page of the app keeps running: its background sync would be refused first and leave by
    // itself (design offline 8.5), and the request below would no longer be the next one.
    await page.goto("about:blank");

    await setProfileActive(user.email, false);
    await page.goto("/my-tasks");

    await expect(page).toHaveURL("/login?reason=disabled");
    await expect(formMessage(page)).toHaveText(DISABLED);
    // The session is really gone, not just hidden.
    await page.goto("/my-tasks");
    await expect(page).toHaveURL("/login");
  });
});
