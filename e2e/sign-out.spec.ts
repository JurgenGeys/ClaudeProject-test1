import AxeBuilder from "@axe-core/playwright";
import type { BrowserContext, Page } from "@playwright/test";

import { openLoginPage, signIn, signInAs } from "./support/sign-in";
import { BACKOFFICE, type TestUser } from "./support/test-users";
import { expect, test as base } from "./support/test";
import {
  createCustomer,
  createTasksWithStatus,
  ensureUser,
  readTaskPickUp,
  removeCustomersNamed,
  removeTasksOf,
  removeUser,
  setProfileActive,
} from "./support/users";

/**
 * Signing out, an ended session and a deactivated account on a technician's phone (BT-O06, design
 * offline 5.8, 5.9 and 8.5). Every test makes its own technicians, customer and task.
 */

type Fixtures = { technicians: { kevin: TestUser; jens: TestUser }; token: string };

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
    const kevin = await makeTechnician("out-a", "Kevin Uit");
    const jens = await makeTechnician("out-b", "Jens Uit");
    await run({ kevin, jens });
    for (const user of [kevin, jens]) {
      await removeTasksOf(user.email);
      await removeUser(user.email);
    }
  },
  token: async ({}, run) => {
    const token = `Zqxout${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
    await run(token);
    await removeCustomersNamed(token);
  },
});

test.beforeEach(({ isMobile }) => {
  test.skip(!isMobile, "Signing out with a saved copy is for the technician's phone");
});

/** The tests run on plain http, where the marker has no `__Host-` prefix and is not `Secure`. */
const MARKER = "sign_out_pending";
const SIGNED_OUT_G1 = "/login?reason=signed-out";
const SIGNED_OUT_SHELL = "/offline?signed-out";
const SIGNED_OUT_NOTICE =
  "Je bent uitgelogd. Er staan geen taken of klantgegevens meer op deze gsm.";

/** An assigned task of today: what the phone keeps. */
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

/** How many records each store of the phone holds, and whether the sign-out flag is set. */
function phoneContents(page: Page) {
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

const EMPTY = { records: 0, isSigningOut: false };

const cookieNames = async (context: BrowserContext) =>
  (await context.cookies()).map((cookie) => cookie.name);

/** As `document.cookie` of the app sets it, but without telling the tabs that are open. */
const setMarker = (context: BrowserContext) =>
  context.addCookies([
    // A host name without a dot in front: a cookie for this host only, as the app sets it.
    { name: MARKER, value: "1", domain: "localhost", path: "/", secure: false, sameSite: "Lax" },
  ]);

/** Signs in and opens "Mijn taken" so that the phone holds the copy and the shell. */
async function openWithCopy(page: Page, user: TestUser, token: string): Promise<void> {
  await signInAs(page, user);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.reload();
  await expect(page.getByText(`${token} klant`)).toBeVisible();
  await expect.poll(async () => (await phoneContents(page)).records).toBeGreaterThan(0);
}

const signOutButton = (page: Page) => page.getByRole("button", { name: "Uitloggen" });
const signedOutHeading = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Je bent uitgelogd." });
/** The button of a login form that may be used: before that the phone is not wiped yet. */
const loginForm = (page: Page) =>
  page.locator('form[data-hydrated="true"]').getByRole("button", { name: "Aanmelden" });

async function expectNothingOf(page: Page, user: TestUser, token: string): Promise<void> {
  for (const text of [token, user.fullName, "Teststraat"]) {
    await expect(page.getByText(text).filter({ visible: true })).toHaveCount(0);
  }
}

async function scan(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, html: nodes[0]?.html }))).toEqual([]);
}

test("US-43 AC-6: after signing out, the next technician on the phone sees nothing of the previous one", async ({
  page,
  context,
  technicians: { kevin, jens },
  token,
}) => {
  await taskToday(kevin, token);
  await openWithCopy(page, kevin, token);

  await signOutButton(page).click();

  await expect(page).toHaveURL(SIGNED_OUT_G1);
  await expect(page.getByText(SIGNED_OUT_NOTICE)).toBeVisible();
  await expect(loginForm(page)).toBeVisible();
  expect(await phoneContents(page)).toEqual(EMPTY);
  expect((await cookieNames(context)).filter((name) => /^sb-|sign_out/.test(name))).toEqual([]);
  await expect
    .poll(() =>
      page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length),
    )
    .toBe(0);
  await scan(page);

  await signIn(page, jens);
  await expect(page).toHaveURL("/my-tasks");
  await expectNothingOf(page, kevin, token);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await expect.poll(async () => (await phoneContents(page)).records).toBeGreaterThan(0);

  await context.setOffline(true);
  await page.goto("/my-tasks");
  await expect(page.getByText(jens.fullName)).toBeVisible();
  await expectNothingOf(page, kevin, token);
});

test("BT-O06: signing out without a connection from a task, then back: nothing is shown", async ({
  page,
  context,
  technicians: { kevin },
  token,
}) => {
  const number = await taskToday(kevin, token);
  await openWithCopy(page, kevin, token);
  // A navigation within the app, so T1 and T2 are in the memory of this document.
  await page.locator(`a[href="/my-tasks/${number}"]`).click();
  await expect(page.getByText("Teststraat").filter({ visible: true }).first()).toBeVisible();
  await page.evaluate(() => Object.assign(window, { sameDocument: true }));

  await context.setOffline(true);
  await signOutButton(page).click();

  await expect(page).toHaveURL(SIGNED_OUT_SHELL);
  await expect(signedOutHeading(page)).toBeVisible();
  expect(await page.evaluate(() => "sameDocument" in window)).toBe(false);
  expect(await phoneContents(page)).toEqual({ records: 0, isSigningOut: true });
  await expectNothingOf(page, kevin, token);
  await scan(page);

  await page.goBack();
  await expect(signedOutHeading(page)).toBeVisible();
  await expectNothingOf(page, kevin, token);

  // With the connection back the screen completes it by itself.
  await context.setOffline(false);
  await expect(page).toHaveURL(SIGNED_OUT_G1, { timeout: 15_000 });
  await expect(loginForm(page)).toBeVisible();
  expect(await phoneContents(page)).toEqual(EMPTY);
  expect((await cookieNames(context)).filter((name) => /^sb-|sign_out/.test(name))).toEqual([]);

  await page.goto("/my-tasks");
  await expect(page).toHaveURL("/login");
  await expectNothingOf(page, kevin, token);
});

test("BT-O06: the server completes an offline sign-out without the service worker, also from a link outside", async ({
  page,
  context,
  technicians: { kevin },
  token,
}) => {
  await taskToday(kevin, token);
  await openWithCopy(page, kevin, token);
  await context.setOffline(true);
  await signOutButton(page).click();
  await expect(signedOutHeading(page)).toBeVisible();

  await page.evaluate(async () => {
    for (const registration of await navigator.serviceWorker.getRegistrations()) {
      await registration.unregister();
    }
  });
  await page.goto("about:blank");
  await context.setOffline(false);
  await page.goto("/my-tasks");

  await expect(page).toHaveURL(SIGNED_OUT_G1);
  await expectNothingOf(page, kevin, token);
});

test("BT-O06: after signing out, back shows nothing of the account", async ({
  page,
  technicians: { kevin },
  token,
}) => {
  const number = await taskToday(kevin, token);
  await openWithCopy(page, kevin, token);
  await page.locator(`a[href="/my-tasks/${number}"]`).click();
  await signOutButton(page).filter({ visible: true }).click();
  await expect(page).toHaveURL(SIGNED_OUT_G1);
  await expect(loginForm(page)).toBeVisible();

  await page.goBack();

  await expect(loginForm(page)).toBeVisible();
  await expectNothingOf(page, kevin, token);
});

test("BT-O06: signing out in one tab empties the other one", async ({
  page,
  context,
  technicians: { kevin },
  token,
}) => {
  const number = await taskToday(kevin, token);
  await openWithCopy(page, kevin, token);
  const other = await context.newPage();
  await other.goto(`/my-tasks/${number}`);
  await expect(other.getByText("Teststraat").first()).toBeVisible();

  await page.bringToFront();
  await signOutButton(page).click();

  await expect(page).toHaveURL(/\/login/);
  await expect(other).toHaveURL(/\/login/);
  await expectNothingOf(other, kevin, token);
  await expect(loginForm(other)).toBeVisible();
  await expect.poll(() => phoneContents(page)).toEqual(EMPTY);
});

test("BT-O06: a tab that missed the message leaves as soon as it is visible again", async ({
  page,
  context,
  technicians: { kevin },
  token,
}) => {
  await taskToday(kevin, token);
  await openWithCopy(page, kevin, token);

  await setMarker(context);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

  await expect(page).toHaveURL(SIGNED_OUT_G1);
  // The form only appears once the phone is clean.
  await expect(loginForm(page)).toBeVisible();
  await expectNothingOf(page, kevin, token);
  expect(await phoneContents(page)).toEqual(EMPTY);
});

test("BT-O06: with the marker the server runs nothing and gives nothing", async ({
  page,
  context,
  technicians: { kevin },
  token,
}) => {
  const number = await taskToday(kevin, token);
  await signInAs(page, kevin, `/my-tasks/${number}`);
  await page.getByRole("button", { name: "Oppikken" }).click();
  await expect(page.getByRole("button", { name: "Ja, ik vertrek" })).toBeVisible();
  await setMarker(context);

  // What the router of the app and the copy would fetch.
  for (const [address, headers] of [
    [`/my-tasks/${number}`, { RSC: "1" }],
    ["/my-tasks", { "Next-Router-Prefetch": "1", RSC: "1" }],
    ["/api/offline/v1/snapshot", {}],
    [SIGNED_OUT_G1, { RSC: "1" }],
  ] as [string, Record<string, string>][]) {
    const answer = await page.evaluate(
      async ([url, sent]) => {
        const response = await fetch(url as string, { headers: sent as Record<string, string> });
        return {
          status: response.status,
          body: await response.text(),
          headers: Object.fromEntries(response.headers),
        };
      },
      [address, headers] as const,
    );
    expect(answer.status, address).toBe(401);
    expect(answer.body, address).toBe('{"error":"signed_out"}');
    expect(answer.headers).toMatchObject({
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
    });
    expect(answer.headers["content-security-policy"]).toContain("default-src 'self'");
  }

  // The Server Action of "Oppikken" is refused before it runs.
  const refused = page.waitForResponse(
    (response) => response.request().method() === "POST" && response.status() === 401,
  );
  await page.getByRole("button", { name: "Ja, ik vertrek" }).click();
  await refused;
  expect((await readTaskPickUp(number)).status).toBe("assigned");
});

test("BT-O06: a sign-out that stopped halfway is completed on the next opening", async ({
  page,
  context,
  technicians: { kevin },
  token,
}) => {
  await taskToday(kevin, token);

  await test.step("after the marker, before the wipe", async () => {
    await openWithCopy(page, kevin, token);
    // As after a crash: the app is gone, and is then opened again.
    await page.goto("about:blank");
    await setMarker(context);
    await page.goto("/my-tasks");
    await expect(page).toHaveURL(SIGNED_OUT_G1);
    await expect(loginForm(page)).toBeVisible();
    expect(await phoneContents(page)).toEqual(EMPTY);
  });

  await test.step("with the flag but without the marker", async () => {
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          const open = indexedDB.open("planning-offline");
          open.onsuccess = () => {
            const transaction = open.result.transaction("control", "readwrite");
            transaction.objectStore("control").put(true, "signOutPending");
            transaction.oncomplete = () => {
              open.result.close();
              resolve();
            };
          };
        }),
    );
    await page.goto("/login");
    await expect(page).toHaveURL(SIGNED_OUT_G1);
    await expect(loginForm(page)).toBeVisible();
    expect(await phoneContents(page)).toEqual(EMPTY);
  });
});

test("BT-O06: a link to the route from outside signs nobody out", async ({
  page,
  technicians: { kevin },
  token,
}) => {
  await taskToday(kevin, token);
  await openWithCopy(page, kevin, token);

  await page.goto("/auth/finish-sign-out");

  await expect(page).toHaveURL("/my-tasks");
  await expect(page.getByText(`${token} klant`)).toBeVisible();
});

test("BT-O06: when the session is over by the clock of the phone, the saved tasks are gone", async ({
  page,
  context,
  technicians: { kevin },
  token,
}) => {
  await taskToday(kevin, token);
  await openWithCopy(page, kevin, token);

  await page.clock.setFixedTime(Date.now() + 8 * 24 * 60 * 60 * 1000);
  await context.setOffline(true);
  await page.goto("/my-tasks");

  await expect(
    page.getByRole("heading", { name: "Je sessie is verlopen. Meld je opnieuw aan." }),
  ).toBeVisible();
  await expectNothingOf(page, kevin, token);
  expect((await phoneContents(page)).records).toBe(0);
});

test("US-08 AC-4: a deactivated technician loses the saved tasks at the next contact, also offline", async ({
  page,
  context,
  technicians: { kevin },
  token,
}) => {
  await taskToday(kevin, token);
  await openWithCopy(page, kevin, token);

  // The next contact: the copy is updated when the connection comes back.
  await context.setOffline(true);
  await setProfileActive(kevin.email, false);
  await context.setOffline(false);

  await expect(page).toHaveURL("/login?reason=disabled");
  await expect(
    page.getByText("Je account is uitgeschakeld. Neem contact op met kantoor."),
  ).toBeVisible();
  await expect(loginForm(page)).toBeVisible();
  expect(await phoneContents(page)).toEqual(EMPTY);

  await context.setOffline(true);
  await page.goto("/my-tasks");
  await expect(
    page.getByRole("heading", { name: "Er staan nog geen taken op deze gsm." }),
  ).toBeVisible();
  await expectNothingOf(page, kevin, token);
});

test.describe("a marker cookie that the browser does not remove", () => {
  // The route below must see the requests.
  test.use({ serviceWorkers: "block" });

  test("BT-O06: no loop, at most two requests to the route and then the fixed page", async ({
    page,
    context,
    technicians: { kevin },
  }) => {
    await signInAs(page, kevin);
    // Played by the test, not by the app: the removal of the marker never reaches the browser.
    await context.route("**/auth/finish-sign-out**", async (route) => {
      const response = await route.fetch({ maxRedirects: 0 });
      // Fetching stored the removal in the cookies of the context already: put the marker back.
      await setMarker(context);
      const headers: Record<string, string> = response.headers();
      headers["set-cookie"] = response
        .headersArray()
        .filter(
          ({ name, value }) => name.toLowerCase() === "set-cookie" && !value.startsWith(MARKER),
        )
        .map(({ value }) => value)
        .join("\n");
      await route.fulfill({ response, headers });
    });
    let attempts = 0;
    page.on("request", (request) => {
      if (request.isNavigationRequest() && request.url().includes("/auth/finish-sign-out")) {
        attempts += 1;
      }
    });
    const stuck = page.getByRole("heading", { name: "Uitloggen is nog niet helemaal klaar" });

    // Away from the app, which would otherwise react to the marker itself.
    await page.goto("about:blank");
    await setMarker(context);
    await page.goto("/auth/finish-sign-out");

    await expect(stuck).toBeVisible();
    await expect(page).toHaveURL("/auth/finish-sign-out?retry=1");
    expect(attempts).toBeLessThanOrEqual(2);
    await scan(page);

    attempts = 0;
    await setMarker(context);
    await page.getByRole("link", { name: "Opnieuw proberen" }).click();
    await expect(stuck).toBeVisible();
    expect(attempts).toBeLessThanOrEqual(2);
  });
});

/** Nothing can be typed or sent: the area is inert, so there is no focus and no click. */
async function expectBlockedLogin(page: Page): Promise<void> {
  const email = page.getByLabel("E-mailadres");
  await expect(email).toBeVisible();
  await expect(page.getByRole("link", { name: "Wachtwoord vergeten?" })).toBeVisible();
  await expect(page.getByText("We kijken of er nog gegevens")).toBeVisible();
  expect(
    await email.evaluate((input: HTMLInputElement) => {
      input.focus();
      return { hasFocus: document.activeElement === input, isInert: !!input.closest("[inert]") };
    }),
  ).toEqual({ hasFocus: false, isInert: true });
  // A real click on the place of the button: Playwright's own `click` would wait until it works.
  const box = (await page.locator("button[type=submit]").boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.keyboard.press("Enter");
}

function recordPosts(page: Page): string[] {
  const posts: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST") {
      posts.push(request.url());
    }
  });
  return posts;
}

async function expectUsableLogin(page: Page): Promise<void> {
  await page.locator('form[data-hydrated="true"]:visible').waitFor();
  await page.getByLabel("E-mailadres").focus();
  await expect(page.getByLabel("E-mailadres")).toBeFocused();
}

test("BT-O06: the login form cannot be used before React is there", async ({ page }) => {
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js", async (route) => {
    await held;
    await route.continue();
  });
  const posts = recordPosts(page);

  // Not "load": that waits for the scripts that are held back.
  await page.goto("/login", { waitUntil: "commit" });
  await expectBlockedLogin(page);
  expect(posts).toEqual([]);

  release();
  await expectUsableLogin(page);
});

test("BT-O06: the login form cannot be used while the phone is still wiping", async ({
  page,
  context,
}) => {
  await openLoginPage(page);
  // Another tab holds the database, so the wipe on the login page has to wait for it.
  const holder = await context.newPage();
  await holder.goto("/manifest.webmanifest");
  await holder.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const open = indexedDB.open("planning-offline");
        open.onsuccess = () => {
          const names = [...open.result.objectStoreNames];
          const transaction = open.result.transaction(names, "readwrite");
          const store = transaction.objectStore(names[0]!);
          const hold = () => {
            if (!("isReleased" in window)) {
              store.count().onsuccess = hold;
            }
          };
          hold();
          resolve();
        };
      }),
  );
  const posts = recordPosts(page);

  await page.reload();
  await expectBlockedLogin(page);
  expect(posts).toEqual([]);

  await holder.evaluate(() => Object.assign(window, { isReleased: true }));
  await expectUsableLogin(page);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  // Not "visible": Next streams this part into a hidden block that only a script reveals, with
  // or without the clean-up step.
  test("BT-O06: the server HTML holds the login form and the link, and nothing blocks them", async ({
    page,
  }) => {
    await page.goto("/login");

    await expect(page.locator('form input[name="email"]')).toHaveCount(1);
    await expect(page.locator('form a[href="/forgot-password"]')).toHaveCount(1);
    await expect(page.locator("[inert]")).toHaveCount(0);
  });
});
