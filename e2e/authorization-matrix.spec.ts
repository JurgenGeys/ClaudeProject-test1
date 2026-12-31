import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, type APIRequestContext, type APIResponse, type Page } from "@playwright/test";

import { test as base } from "./support/test";
import {
  brusselsDay,
  createInvitedTechnician,
  createWorld,
  loneUser,
  makeRecoverySession,
  readTaskVersion,
  removeWorld,
  sessionIdOf,
  snapshotWorld,
  type World,
} from "./support/authorization-support";
import {
  ACTIONS,
  AUTH_REFUSALS,
  MESSAGES,
  ROUTES,
  SESSION_ENDING_ACTIONS,
  type ActionEntry,
  type ActionOutcome,
  type Heading,
  type RouteEntry,
  type State,
} from "./support/authorization-matrix";
import { countMails, waitForConfirmLinks } from "./support/mailbox";
import { signIn, signInAs } from "./support/sign-in";
import { TEST_PASSWORD, type TestUser } from "./support/test-users";
import {
  authAccountExists,
  PROTECTED_TEST_IP,
  blockLoginOf,
  createOpenTask,
  ensureUser,
  readCustomersNamed,
  readProfileId,
  removeUser,
  setProfileActive,
} from "./support/users";

/**
 * The authorization matrix as proof, against the running application (the production build, with
 * a local Supabase). `e2e/support/authorization-matrix.ts` says, for every page, route handler
 * and Server Action and for every kind of visitor (not signed in, technician, backoffice, switched
 * off, invited without a password), what must happen. `src/app/authorization-matrix.test.ts`
 * proves that the matrix lists everything in the file tree; the first test below proves it for
 * what the build actually contains.
 *
 * Pages and route handlers are opened in the browser (and asked once more without following
 * redirects, to read the raw answer). Server Actions are posted to directly with a forged form:
 * the action ids come from the build (`.next/server/server-reference-manifest.json`), so every
 * action is reached exactly as the browser would reach it, but with any data and from any
 * session. A refused request must also leak nothing: no customer, no task, no other person.
 *
 * Authorization does not depend on the screen size, so this file only runs on the laptop project
 * (every sign-in counts towards the rate limit of the local Auth server).
 */

type Fixtures = { world: World };

const test = base.extend<Fixtures>({
  world: async ({}, run, testInfo) => {
    const world = await createWorld(testInfo.project.name, "authz");
    try {
      await run(world);
    } finally {
      await removeWorld(world);
    }
  },
});

test.beforeEach(({ isMobile }) => {
  test.skip(isMobile, "authorization does not depend on the screen size");
});

// ---------------------------------------------------------------------------------------------
// Addresses, people and texts
// ---------------------------------------------------------------------------------------------

/** The address to open for a route pattern: a real task, customer or period of this test. */
function addressOf(pattern: string, world: World): string {
  const { tasks } = world;
  switch (pattern) {
    case "/tasks/[number]":
      return `/tasks/${tasks.assigned}`;
    case "/tasks/[number]/edit":
      return `/tasks/${tasks.assigned}/edit`;
    case "/customers/[id]":
      return `/customers/${world.customerId}`;
    case "/my-tasks/[number]":
      return `/my-tasks/${tasks.pickedUp}`;
    case "/my-tasks/[number]/complete":
      return `/my-tasks/${tasks.pickedUp}/complete`;
    case "/tasks/export/download":
      return `${pattern}?from=${brusselsDay(-1)}&to=${brusselsDay(1)}&scope=all`;
    default:
      return pattern;
  }
}

/** What a visitor in this state must never see: the data of this test and of other people. */
function secretsFor(world: World, own: TestUser | null): string[] {
  const names = [
    world.office,
    world.technician,
    world.other,
    world.spare,
    world.dormant,
    world.pending,
  ]
    .map((user) => user.fullName)
    .filter((name) => name !== own?.fullName);
  return [world.token, ...names];
}

function expectNoLeak(text: string, secrets: string[], where: string): void {
  for (const secret of secrets) {
    expect(text, `${where} leaks "${secret}"`).not.toContain(secret);
  }
}

function headingLocator(page: Page, heading: Heading, world: World) {
  const name =
    "text" in heading
      ? heading.text
      : "pattern" in heading
        ? heading.pattern
        : new RegExp(world.token);
  return page.getByRole("heading", { level: 1, name, exact: "text" in heading }).filter({
    visible: true,
  });
}

// ---------------------------------------------------------------------------------------------
// Signing in as one of the states
// ---------------------------------------------------------------------------------------------

type Visitor = { page: Page; user: TestUser | null };

/** Opens the link of the invitation mail and presses the button, like the invited technician. */
async function startInviteSession(page: Page, user: TestUser): Promise<void> {
  await createInvitedTechnician(user.email, user.fullName);
  const [link] = await waitForConfirmLinks(user.email);
  await page.goto(link);
  await expect(page).toHaveURL(/\/auth\/confirm\?/);
  await page.getByRole("button", { name: "Wachtwoord instellen" }).click();
  await expect(page).toHaveURL(/\/set-password\?mode=invite$/);
}

/**
 * Asks for a "wachtwoord vergeten" link, opens it and presses the button, like a user who forgot
 * the password: the session that this leaves is a recovery session (`reset-pending`). The mail
 * limit of the local Auth server asks for a short interval between two mails to one address, so
 * a request that was swallowed is repeated.
 */
async function startResetSession(page: Page, user: TestUser): Promise<void> {
  await ensureUser(user);
  const before = await countMails(user.email);
  await expect(async () => {
    await page.goto("/forgot-password");
    await page.locator('form[data-hydrated="true"]:visible').waitFor();
    const main = page.locator("main:visible");
    await main.getByLabel("E-mailadres").fill(user.email);
    await main.getByRole("button", { name: "Stuur mij een link" }).click();
    await expect(page.getByRole("status")).toBeVisible();
    expect(await countMails(user.email)).toBeGreaterThan(before);
  }).toPass({ timeout: 30_000 });
  const [link] = await waitForConfirmLinks(user.email, before + 1);
  await page.goto(link);
  await expect(page).toHaveURL(/\/auth\/confirm\?/);
  await page.getByRole("button", { name: "Wachtwoord instellen" }).click();
  await expect(page).toHaveURL(/\/set-password\?mode=reset$/);
}

/** The session of a signed-in user, turned into a recovery session that was confirmed 25 hours ago. */
async function expireSession(page: Page, user: TestUser): Promise<void> {
  const confirmed = new Date(Date.now() - 25 * 3_600_000);
  await makeRecoverySession(user.email, await sessionIdOf(page), confirmed);
}

/**
 * Signed in, with no page of the app running. A technician's page syncs in the background and leaves
 * by itself as soon as the server refuses (design offline 8.5), which ends the session that the
 * requests of a test still need.
 */
async function signInAndClosePage(page: Page, user: TestUser): Promise<void> {
  await signInAs(page, user);
  await page.goto("about:blank");
}

// ---------------------------------------------------------------------------------------------
// Pages and route handlers
// ---------------------------------------------------------------------------------------------

/** The saved copy of the technician: his own picked up task, nothing of a colleague. */
function expectOwnSnapshot(
  snapshot: { tasks: { number: number }[] },
  text: string,
  secrets: string[],
  world: World,
  where: string,
): void {
  const numbers = snapshot.tasks.map((task) => task.number);
  expect(numbers, where).toContain(world.tasks.pickedUp);
  expect(numbers, where).not.toContain(world.tasks.foreignAssigned);
  expect(numbers, where).not.toContain(world.tasks.foreignPickedUp);
  // The token of this test is part of the name of the own customer, so it is expected here.
  expectNoLeak(
    text,
    secrets.filter((secret) => secret !== world.token),
    where,
  );
}

async function checkRoute(visitor: Visitor, route: RouteEntry, state: State, world: World) {
  const { page } = visitor;
  const outcome = route.outcomes[state];
  const address = addressOf(route.pattern, world);
  const secrets = secretsFor(world, visitor.user);
  const where = `${route.pattern} as ${state}`;

  if (route.kind === "handler") {
    const response = await page.request.get(address, { maxRedirects: 0 });
    const text = await response.text();
    if (outcome.type === "handler-redirect") {
      expect([307, 308], where).toContain(response.status());
      const location = new URL(response.headers()["location"], "http://localhost");
      expect(location.pathname + location.search, where).toBe(outcome.to);
      expectNoLeak(text, secrets, where);
    } else if (outcome.type === "http") {
      expect(response.status(), where).toBe(outcome.status);
      if (outcome.text !== undefined) {
        expect(text, where).toBe(outcome.text);
        expectNoLeak(text, secrets, where);
      } else if (route.pattern === "/api/offline/v1/snapshot") {
        expectOwnSnapshot(JSON.parse(text), text, secrets, world, where);
      } else {
        // The export of the office itself: a file with this test's own customer in it.
        expect(response.headers()["content-type"], where).toContain("text/csv");
        expect(text, where).toContain(world.customerName);
      }
    } else {
      throw new Error(`${where}: a route handler cannot have the outcome ${outcome.type}`);
    }
    return;
  }

  // What the server answers on the first request, without following anything: a refused
  // request must not carry data, not even in the page source or the streamed page data.
  const raw = await page.request.get(address, { maxRedirects: 0 });
  if (!(outcome.type === "page" && route.access !== "public")) {
    expectNoLeak(await raw.text(), secrets, `${where} (raw answer)`);
  }

  await page.goto(address);
  if (outcome.type === "page") {
    await expect(page, where).toHaveURL(address);
    await expect(headingLocator(page, outcome.heading, world), where).toBeVisible();
  } else if (outcome.type === "redirect") {
    await expect(page, where).toHaveURL(outcome.to);
    if (outcome.heading) {
      await expect(headingLocator(page, outcome.heading, world), where).toBeVisible();
    }
  } else if (outcome.type === "not-for-you") {
    await expect(page, where).toHaveURL(address);
    await expect(
      page.getByRole("heading", { level: 1, name: MESSAGES.notForYou }),
      where,
    ).toBeVisible();
    expectNoLeak(await page.locator("body").innerText(), secrets, `${where} (visible text)`);
  } else if (outcome.type === "not-found") {
    await expect(page, where).toHaveURL(address);
    await expect(
      page.getByRole("heading", { level: 1, name: MESSAGES.notFound }),
      where,
    ).toBeVisible();
    expectNoLeak(await page.locator("body").innerText(), secrets, `${where} (visible text)`);
  } else {
    throw new Error(`${where}: a page cannot have the outcome ${outcome.type}`);
  }
}

test.describe("pages and route handlers", () => {
  test("every build route is in the matrix, and every action id is known", async () => {
    const manifestDir = join(process.cwd(), ".next", "server");
    const appPaths = Object.keys(
      JSON.parse(readFileSync(join(manifestDir, "app-paths-manifest.json"), "utf8")),
    );
    // Routes the framework adds itself: the 404 page, the global error page and the icon.
    const own = new Set(["/_global-error/page", "/_not-found/page", "/favicon.ico/route"]);
    // Metadata files of the app (ADR-0013): no session, no data, the same for everybody, so they are
    // not in the matrix. Named one by one, and they must be in the build: anything else still fails.
    const metadata = ["/apple-icon/[__metadata_id__]/route", "/manifest.webmanifest/route"];
    expect(appPaths).toEqual(expect.arrayContaining(metadata));
    const built = appPaths
      .filter((path) => !own.has(path) && !metadata.includes(path))
      .map((path) => {
        const segments = path.split("/").filter((s) => s && !/^\(.*\)$/.test(s));
        return `/${segments.slice(0, -1).join("/")}`;
      })
      .sort();
    expect(built).toEqual(ROUTES.map((route) => route.pattern).sort());

    const manifest = JSON.parse(
      readFileSync(join(manifestDir, "server-reference-manifest.json"), "utf8"),
    ) as { node: Record<string, { filename: string; exportedName: string }> };
    const actionKeys = Object.values(manifest.node)
      .map((entry) => `${entry.filename.replace(/^src\//, "")}#${entry.exportedName}`)
      .sort();
    expect(actionKeys).toEqual(ACTIONS.map((action) => action.key).sort());
  });

  for (const state of [
    "anonymous",
    "technician",
    "backoffice",
    "invited",
    "reset-pending",
  ] as const) {
    test(`${state}: every page and route handler`, async ({ page, world }, testInfo) => {
      test.setTimeout(180_000);
      let user: TestUser | null = null;
      if (state === "reset-pending") {
        user = loneUser(testInfo.project.name, "authz-reset", "Rik Herstel");
        try {
          await startResetSession(page, user);
          await runAllRoutes({ page, user }, state, world);
        } finally {
          await removeUser(user.email);
        }
        return;
      }
      if (state === "technician") {
        user = world.technician;
        await signInAs(page, user);
      } else if (state === "backoffice") {
        user = world.office;
        await signInAs(page, user);
      } else if (state === "invited") {
        user = loneUser(testInfo.project.name, "authz-invited", "Ine Uitgenodigd");
        try {
          await startInviteSession(page, user);
          await runAllRoutes({ page, user }, state, world);
        } finally {
          await removeUser(user.email);
        }
        return;
      }
      await runAllRoutes({ page, user }, state, world);
    });
  }

  test("disabled: every page and route handler (a fresh session for each, because the first request ends it)", async ({
    newContext,
    baseURL,
    world,
  }, testInfo) => {
    test.setTimeout(300_000);
    const user = loneUser(testInfo.project.name, "authz-disabled", "Bram Uitgeschakeld");
    await ensureUser(user);
    try {
      for (const route of ROUTES) {
        await setProfileActive(user.email, true);
        const context = await newContext({ baseURL });
        try {
          const page = await context.newPage();
          await signInAndClosePage(page, user);
          // Switched off while signed in: the session is still valid, the account is not.
          await setProfileActive(user.email, false);
          await test.step(route.pattern, () =>
            checkRoute({ page, user }, route, "disabled", world),
          );
        } finally {
          await context.close();
        }
      }
    } finally {
      await removeUser(user.email);
    }
  });

  test("reset-expired: every page and route handler (a fresh session for each, because the first request ends it)", async ({
    newContext,
    baseURL,
    world,
  }, testInfo) => {
    test.setTimeout(300_000);
    const user = loneUser(testInfo.project.name, "authz-expired", "Rik Verlopen");
    await ensureUser(user);
    try {
      for (const route of ROUTES) {
        const context = await newContext({ baseURL });
        try {
          const page = await context.newPage();
          await signInAndClosePage(page, user);
          // The recovery session was confirmed more than 24 hours ago.
          await expireSession(page, user);
          await test.step(route.pattern, () =>
            checkRoute({ page, user }, route, "reset-expired", world),
          );
        } finally {
          await context.close();
        }
      }
    } finally {
      await removeUser(user.email);
    }
  });

  test("a made-up address gives the login page to a visitor and the 404 page to a user", async ({
    page,
    world,
  }) => {
    await page.goto("/bestaat-niet");
    await expect(page).toHaveURL("/login");
    await signInAs(page, world.technician);
    await page.goto("/bestaat-niet");
    await expect(
      page.getByRole("heading", { level: 1, name: "Deze pagina bestaat (nog) niet" }),
    ).toBeVisible();
  });

  test("a technician cannot open the task or the completion form of a colleague, and learns nothing from the answer", async ({
    page,
    world,
  }) => {
    await signInAs(page, world.technician);
    const secrets = secretsFor(world, world.technician);
    for (const address of [
      `/my-tasks/${world.tasks.foreignAssigned}`,
      `/my-tasks/${world.tasks.foreignPickedUp}`,
      `/my-tasks/${world.tasks.foreignPickedUp}/complete`,
      `/my-tasks/99999999`,
    ]) {
      const raw = await page.request.get(address, { maxRedirects: 0 });
      expectNoLeak(await raw.text(), secrets, `${address} (raw answer)`);
      await page.goto(address);
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: "Deze taak bestaat niet of is niet aan jou toegewezen.",
        }),
        address,
      ).toBeVisible();
      expectNoLeak(await page.locator("body").innerText(), secrets, `${address} (visible text)`);
    }
  });
});

async function runAllRoutes(visitor: Visitor, state: State, world: World): Promise<void> {
  for (const route of ROUTES) {
    await test.step(route.pattern, () => checkRoute(visitor, route, state, world));
  }
}

// ---------------------------------------------------------------------------------------------
// Server Actions
// ---------------------------------------------------------------------------------------------

type Manifest = { node: Record<string, { filename: string; exportedName: string }> };

function actionIds(): Map<string, string> {
  const manifest = JSON.parse(
    readFileSync(join(process.cwd(), ".next", "server", "server-reference-manifest.json"), "utf8"),
  ) as Manifest;
  return new Map(
    Object.entries(manifest.node).map(([id, entry]) => [
      `${entry.filename.replace(/^src\//, "")}#${entry.exportedName}`,
      id,
    ]),
  );
}

function hostOf(entry: ActionEntry, world: World): string {
  return entry.host
    .replace(/^\/tasks\/1/, `/tasks/${world.tasks.assigned}`)
    .replace(/^\/customers\/1/, `/customers/${world.customerId}`)
    .replace(/^\/my-tasks\/1/, `/my-tasks/${world.tasks.pickedUp}`);
}

type Versions = Record<
  "assigned" | "pickedUp" | "completed" | "invoiced" | "foreignAssigned" | "foreignPickedUp",
  string
>;

/**
 * The fields of a forged form. For a caller that must be refused the form is complete and valid:
 * if the check were missing, the action would do what it says (create the customer, cancel the
 * task, ...) and the snapshot at the end would differ. For a caller that must get through, the
 * form is empty, so the action stops at its own validation and changes nothing.
 */
async function forgedFields(
  key: string,
  world: World,
  versions: Versions,
  profileIds: Record<"other" | "spare" | "dormant" | "pending", string>,
  outcome: ActionOutcome,
): Promise<Record<string, string>> {
  const { tasks, token } = world;
  const through = outcome.type === "gate-passed";
  if (through && key !== "app/set-password/actions.ts#setPassword") {
    return {};
  }
  const taskForm = {
    locationStreet: "Gasthuisstraat 23",
    locationPostalCode: "2300",
    locationCity: "Turnhout",
    workType: "inspection",
    instructions: `Vervalst ${token}`,
    scheduledDate: "2031-05-05",
    startTime: "09:00",
    estimatedMinutes: "60",
    assigneeId: "",
  };
  const customerForm = {
    name: `${token} Vervalst`,
    street: "Gasthuisstraat 23",
    postalCode: "2300",
    city: "Turnhout",
    phone: "",
    email: "",
    notes: "",
  };
  const name = key.split("#")[1];
  switch (name) {
    case "createTask":
      return {
        ...taskForm,
        customerMode: "new",
        customerId: "",
        newCustomerName: `${token} Vervalst`,
        newCustomerPhone: "",
        newCustomerEmail: "",
        newCustomerNotes: "",
      };
    case "updateTask":
      return {
        ...taskForm,
        customerMode: "existing",
        customerId: world.customerId,
        newCustomerName: "",
        newCustomerPhone: "",
        newCustomerEmail: "",
        newCustomerNotes: "",
        taskNumber: String(tasks.assigned),
        version: versions.assigned,
      };
    case "resetTask":
      return {
        taskNumber: String(tasks.pickedUp),
        version: versions.pickedUp,
        assigneeId: profileIds.other,
        scheduledDate: "2031-05-05",
        startTime: "09:00",
      };
    case "correctHours":
      return {
        taskNumber: String(tasks.completed),
        version: versions.completed,
        correctedMinutes: "300",
        reason: `Vervalst ${token}`,
      };
    case "cancelTask":
      return {
        taskNumber: String(tasks.assigned),
        version: versions.assigned,
        reason: `Vervalst ${token}`,
      };
    case "markInvoiced":
      return { task: `${tasks.completed}@${versions.completed}`, view: "task" };
    case "unmarkInvoiced":
      return { task: `${tasks.invoiced}@${versions.invoiced}` };
    case "searchCustomers":
    case "searchMaterialsForCompletion":
      return {};
    case "createCustomer":
      return customerForm;
    case "savePriceVersion":
      return { id: world.material.id, price: "9,99", validFrom: "2031-05-05" };
    case "createMaterial":
      return {
        description: `${token} Vervalst`,
        unit: "piece",
        price: "9,99",
        validFrom: "2031-05-05",
        articleCode: "",
      };
    case "updateMaterial":
      return { ...world.material, description: `${token} Gewijzigd`, articleCode: "" };
    case "deactivateMaterial":
    case "reactivateMaterial":
      return { id: world.material.id };
    case "updateCustomer":
      return { ...customerForm, id: world.customerId, name: `${token} Gewijzigd` };
    case "inviteTechnician":
      return { fullName: "Vervalst", email: `e2e-forged-${token.toLowerCase()}@example.com` };
    case "resendInvite":
    case "revokeInvitation":
      return { id: profileIds.pending };
    case "deactivateTechnician":
      return { id: profileIds.spare };
    case "reactivateTechnician":
      return { id: profileIds.dormant };
    case "unblockLogin":
      // `runAllActions` gave this technician a block; a refused caller must not lift it.
      return { profileId: profileIds.spare };
    case "pickUpTask":
      return { taskNumber: String(tasks.assigned), version: versions.assigned };
    case "completeTask":
      return {
        taskNumber: String(tasks.pickedUp),
        version: versions.pickedUp,
        workedMinutes: "90",
        notes: `Vervalst ${token}`,
      };
    case "setPassword":
      // A password that would be accepted (strong, twice the same), or, for the one session that
      // may choose, two different ones: the form is rejected and nothing is changed.
      return through
        ? { password: "een-sterk-wachtwoord-1", confirmPassword: "een-ander-wachtwoord-2" }
        : { password: "een-sterk-nieuw-wachtwoord", confirmPassword: "een-sterk-nieuw-wachtwoord" };
    case "confirmLink":
      return { token_hash: "geen-geldig-token", type: "invite" };
    case "requestPasswordReset":
      return { email: `e2e-nobody-${token.toLowerCase()}@example.com` };
    default:
      return {};
  }
}

/** The body of a Server Action request, as the browser sends it (React's reply format). */
function requestBody(shape: ActionEntry["shape"], fields: Record<string, string>, text: string) {
  if (shape === "none" || shape === "text") {
    return {
      contentType: "text/plain;charset=UTF-8",
      data: Buffer.from(shape === "none" ? "[]" : JSON.stringify([text])),
    };
  }
  const boundary = `----e2eforged${Math.random().toString(36).slice(2)}`;
  const part = (name: string, value: string) =>
    `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`;
  // The form fields come first and the argument list last: the server reads a multipart body as
  // a stream and resolves the reference to the form (`$K1`) when it meets the list.
  const parts = Object.entries(fields).map(([name, value]) => part(`_1_${name}`, value));
  const args = shape === "state-form" ? '[null,"$K1"]' : '["$K1"]';
  parts.push(part("0", args));
  return {
    contentType: `multipart/form-data; boundary=${boundary}`,
    data: Buffer.from(`${parts.join("")}--${boundary}--\r\n`),
  };
}

async function postAction(
  request: APIRequestContext,
  baseURL: string,
  id: string,
  host: string,
  shape: ActionEntry["shape"],
  fields: Record<string, string>,
  text: string,
): Promise<APIResponse> {
  const { contentType, data } = requestBody(shape, fields, text);
  return request.post(host, {
    data,
    maxRedirects: 0,
    headers: {
      "next-action": id,
      accept: "text/x-component",
      origin: baseURL,
      "content-type": contentType,
    },
  });
}

async function expectActionOutcome(
  response: APIResponse,
  outcome: ActionOutcome,
  secrets: string[],
  where: string,
  token: string,
): Promise<void> {
  const text = await response.text();
  const redirect = response.headers()["x-action-redirect"];
  switch (outcome.type) {
    case "proxy-login": {
      expect([307, 308], where).toContain(response.status());
      const location = new URL(response.headers()["location"], "http://localhost");
      expect(location.pathname, where).toBe("/login");
      break;
    }
    case "refused":
      expect(response.status(), where).toBe(200);
      expect(text, where).toContain(outcome.message);
      expect(redirect, where).toBeUndefined();
      break;
    case "gate-passed":
      expect(response.status(), where).toBe(200);
      for (const message of AUTH_REFUSALS) {
        expect(text, where).not.toContain(message);
      }
      // The action got past the check and stopped at its own validation: that answer.
      expect(text, where).toContain(outcome.contains.replace("{token}", token));
      break;
    case "redirect":
      expect(redirect, where).toBeDefined();
      expect(redirect!.split(";")[0], where).toBe(outcome.to);
      break;
    case "answers":
      expect(response.status(), where).toBe(200);
      expect(text, where).toContain(outcome.contains);
      break;
  }
  if (outcome.type === "refused" || outcome.type === "proxy-login") {
    expectNoLeak(text, secrets, `${where} (answer)`);
    expect(text, where).not.toContain("Vervalst");
  }
}

/** Everything in the database that a forged request could change. */
async function snapshot(world: World, extra: string[] = []): Promise<unknown> {
  return snapshotWorld(world.token, [...world.emails, ...extra]);
}

async function runAllActions(
  visitor: Visitor,
  state: State,
  world: World,
  baseURL: string,
): Promise<void> {
  const ids = actionIds();
  const versions: Versions = {
    assigned: await readTaskVersion(world.tasks.assigned),
    pickedUp: await readTaskVersion(world.tasks.pickedUp),
    completed: await readTaskVersion(world.tasks.completed),
    invoiced: await readTaskVersion(world.tasks.invoiced),
    foreignAssigned: await readTaskVersion(world.tasks.foreignAssigned),
    foreignPickedUp: await readTaskVersion(world.tasks.foreignPickedUp),
  };
  const profileIds = await readIds(world);
  const secrets = secretsFor(world, visitor.user);
  // A block on signing in for a technician of the world: only the backoffice may lift it, and the
  // snapshot (which holds the counter) proves that a forged request of anybody else did not.
  await blockLoginOf(world.spare.email, new Date(), PROTECTED_TEST_IP);
  const before = await snapshot(world);

  const ordered = [
    ...ACTIONS.filter((entry) => !SESSION_ENDING_ACTIONS.includes(entry.key)),
    ...ACTIONS.filter((entry) => SESSION_ENDING_ACTIONS.includes(entry.key)),
  ];
  for (const entry of ordered) {
    const outcome = entry.outcomes[state];
    const id = ids.get(entry.key);
    expect(id, `${entry.key} is in the build`).toBeDefined();
    const where = `${entry.key} as ${state}`;
    await test.step(where, async () => {
      const fields = await forgedFields(entry.key, world, versions, profileIds, outcome);
      const response = await postAction(
        visitor.page.request,
        baseURL,
        id!,
        hostOf(entry, world),
        entry.shape,
        fields,
        world.token,
      );
      await expectActionOutcome(response, outcome, secrets, where, world.token);
    });
  }

  // Nothing that a forged request tried was done: no customer, no task, no change of any person.
  expect(await snapshot(world)).toEqual(before);
  expect(await authAccountExists(`e2e-forged-${world.token.toLowerCase()}@example.com`)).toBe(
    false,
  );
}

async function readIds(world: World) {
  return {
    other: await readProfileId(world.other.email),
    spare: await readProfileId(world.spare.email),
    dormant: await readProfileId(world.dormant.email),
    pending: await readProfileId(world.pending.email),
  };
}

test.describe("Server Actions, called directly with forged forms", () => {
  for (const state of [
    "anonymous",
    "technician",
    "backoffice",
    "invited",
    "reset-pending",
  ] as const) {
    test(`${state}: every action`, async ({ page, world, baseURL }, testInfo) => {
      test.setTimeout(180_000);
      let user: TestUser | null = null;
      if (state === "reset-pending") {
        user = loneUser(testInfo.project.name, "authz-act-reset", "Rik Herstel");
        try {
          await startResetSession(page, user);
          await runAllActions({ page, user }, state, world, baseURL!);
        } finally {
          await removeUser(user.email);
        }
        return;
      }
      if (state === "technician") {
        user = world.technician;
        await signInAs(page, user);
      } else if (state === "backoffice") {
        user = world.office;
        await signInAs(page, user);
      } else if (state === "invited") {
        user = loneUser(testInfo.project.name, "authz-act-invited", "Ine Uitgenodigd");
        try {
          await startInviteSession(page, user);
          await runAllActions({ page, user }, state, world, baseURL!);
        } finally {
          await removeUser(user.email);
        }
        return;
      }
      await runAllActions({ page, user }, state, world, baseURL!);
    });
  }

  test("disabled: every action (the session stays valid, the account does not)", async ({
    page,
    world,
    baseURL,
  }, testInfo) => {
    test.setTimeout(180_000);
    const user = loneUser(testInfo.project.name, "authz-act-disabled", "Bram Uitgeschakeld");
    await ensureUser(user);
    try {
      await signInAndClosePage(page, user);
      await setProfileActive(user.email, false);
      await runAllActions({ page, user }, "disabled", world, baseURL!);
    } finally {
      await removeUser(user.email);
    }
  });

  test("reset-expired: every action (the session was confirmed more than 24 hours ago)", async ({
    page,
    world,
    baseURL,
  }, testInfo) => {
    test.setTimeout(180_000);
    const user = loneUser(testInfo.project.name, "authz-act-expired", "Rik Verlopen");
    await ensureUser(user);
    try {
      await signInAndClosePage(page, user);
      await expireSession(page, user);
      await runAllActions({ page, user }, "reset-expired", world, baseURL!);
    } finally {
      await removeUser(user.email);
    }
  });

  test("a technician cannot pick up or complete the task of a colleague, and cannot change a password", async ({
    page,
    world,
    baseURL,
    newContext,
  }) => {
    const ids = actionIds();
    await signInAs(page, world.technician);
    const before = await snapshot(world);
    const secrets = secretsFor(world, world.technician);
    const pickUp = ids.get("app/(technician)/my-tasks/actions.ts#pickUpTask")!;
    const complete = ids.get("app/(technician)/my-tasks/actions.ts#completeTask")!;

    await test.step("pick up a task of a colleague", async () => {
      const response = await postAction(
        page.request,
        baseURL!,
        pickUp,
        `/my-tasks/${world.tasks.pickedUp}`,
        "state-form",
        {
          taskNumber: String(world.tasks.foreignAssigned),
          version: await readTaskVersion(world.tasks.foreignAssigned),
        },
        "",
      );
      const text = await response.text();
      expect(text).toContain("Deze taak is niet meer aan jou toegewezen.");
      expectNoLeak(text, secrets, "pickUpTask of a colleague");
    });

    await test.step("complete a task of a colleague", async () => {
      const response = await postAction(
        page.request,
        baseURL!,
        complete,
        `/my-tasks/${world.tasks.pickedUp}/complete`,
        "state-form",
        {
          taskNumber: String(world.tasks.foreignPickedUp),
          version: await readTaskVersion(world.tasks.foreignPickedUp),
          workedMinutes: "90",
          notes: "Vervalst",
        },
        "",
      );
      const text = await response.text();
      expect(text).toContain("Deze taak is niet meer aan jou toegewezen.");
      expectNoLeak(text, secrets, "completeTask of a colleague");
    });

    await test.step("a fully signed-in user cannot choose a new password, and the old one still works", async () => {
      const setPassword = ids.get("app/set-password/actions.ts#setPassword")!;
      const newPassword = "een-sterk-nieuw-wachtwoord";
      const response = await postAction(
        page.request,
        baseURL!,
        setPassword,
        "/set-password",
        "state-form",
        { password: newPassword, confirmPassword: newPassword },
        "",
      );
      expect(await response.text()).toContain(MESSAGES.inviteLinkInvalid);
      // Before the sign-ins below: signing in is a change of its own (last sign-in).
      expect(await snapshot(world)).toEqual(before);

      const fresh = await newContext({ baseURL });
      try {
        const other = await fresh.newPage();
        await signIn(other, world.technician, newPassword);
        await expect(other.locator("form").getByRole("status")).toHaveText(MESSAGES.mismatch);
        await signInAs(other, world.technician);
        expect(TEST_PASSWORD).not.toBe(newPassword);
      } finally {
        await fresh.close();
      }
    });
  });

  test("a technician cannot pick up a task that is not assigned, nor complete one that is finished", async ({
    page,
    world,
    baseURL,
  }) => {
    const ids = actionIds();
    const openTask = await createOpenTask(world.office.email, world.customerId, "2031-03-20");
    await signInAs(page, world.technician);
    const secrets = secretsFor(world, world.technician);
    const pickUp = ids.get("app/(technician)/my-tasks/actions.ts#pickUpTask")!;
    const complete = ids.get("app/(technician)/my-tasks/actions.ts#completeTask")!;

    await test.step("pick up an Open task that is assigned to nobody", async () => {
      const before = await snapshot(world);
      const response = await postAction(
        page.request,
        baseURL!,
        pickUp,
        `/my-tasks/${world.tasks.pickedUp}`,
        "state-form",
        { taskNumber: String(openTask), version: await readTaskVersion(openTask) },
        "",
      );
      const text = await response.text();
      expect(text).toContain("Deze taak is niet meer aan jou toegewezen.");
      expectNoLeak(text, secrets, "pickUpTask of an Open task");
      expect(await snapshot(world)).toEqual(before);
    });

    for (const finished of ["completed", "invoiced"] as const) {
      await test.step(`complete an own task that is ${finished} already, with other hours`, async () => {
        const before = await snapshot(world);
        const number = world.tasks[finished];
        const response = await postAction(
          page.request,
          baseURL!,
          complete,
          `/my-tasks/${world.tasks.pickedUp}/complete`,
          "state-form",
          {
            taskNumber: String(number),
            version: await readTaskVersion(number),
            workedMinutes: "300",
            notes: "Vervalst",
          },
          "",
        );
        const text = await response.text();
        expect(text).toContain(MESSAGES.taskChanged);
        expect(response.headers()["x-action-redirect"]).toBeUndefined();
        expectNoLeak(text, secrets, `completeTask of a ${finished} task`);
        // No second completion, no changed hours, no changed status.
        expect(await snapshot(world)).toEqual(before);
      });
    }
  });

  test("the login and the password reset give nothing away about who has an account", async ({
    page,
    world,
    baseURL,
  }) => {
    const ids = actionIds();
    const login = ids.get("app/login/actions.ts#login")!;
    const reset = ids.get("app/forgot-password/actions.ts#requestPasswordReset")!;
    // The deactivated user has the right password and a profile that is switched off.
    const attempts: [string, string][] = [
      [world.technician.email, "een-verkeerd-wachtwoord"],
      [`e2e-nobody-${world.token.toLowerCase()}@example.com`, "een-verkeerd-wachtwoord"],
      [world.dormant.email, TEST_PASSWORD],
    ];
    for (const [email, password] of attempts) {
      const response = await postAction(
        page.request,
        baseURL!,
        login,
        "/login",
        "state-form",
        { email, password },
        "",
      );
      const text = await response.text();
      expect(text, email).toContain(MESSAGES.mismatch);
      expect(text, email).not.toContain("uitgeschakeld");
      expect(response.headers()["x-action-redirect"], email).toBeUndefined();
    }

    const answers = new Set<string>();
    for (const email of [
      world.technician.email,
      world.dormant.email,
      `e2e-nobody-${world.token.toLowerCase()}@example.com`,
    ]) {
      const response = await postAction(
        page.request,
        baseURL!,
        reset,
        "/forgot-password",
        "state-form",
        { email },
        "",
      );
      answers.add(await response.text());
    }
    expect(answers.size, "one and the same answer for every address").toBe(1);
  });

  /**
   * What happens when an action id is posted to a page that does not have the action (here
   * `/login`): Next.js does not run it there. It forwards the request, with the cookies of the
   * caller, to the page that owns the action, so the action only does what it does for this
   * caller on its own page, where it checks the role first. What comes back depends on that
   * forwarded request:
   * - without a session it meets the login redirect of the proxy, and the answer is `{}`, not a
   *   message of the action;
   * - a technician reaches the action, which refuses, and the answer carries that refusal
   *   (`MESSAGES.forbidden`).
   * The proof is the database: nothing was created, nothing changed.
   */
  for (const caller of ["anonymous", "technician"] as const) {
    test(`a backoffice action posted to a public page does nothing (${caller})`, async ({
      page,
      world,
      baseURL,
    }) => {
      if (caller === "technician") {
        await signInAs(page, world.technician);
      }
      const ids = actionIds();
      const before = await snapshot(world);
      const createCustomer = ids.get("app/(backoffice)/customers/actions.ts#createCustomer")!;
      const response = await postAction(
        page.request,
        baseURL!,
        createCustomer,
        "/login",
        "state-form",
        {
          name: `${world.token} Vervalst`,
          street: "Gasthuisstraat 23",
          postalCode: "2300",
          city: "Turnhout",
        },
        "",
      );
      expect(response.status()).toBe(200);
      const text = await response.text();
      if (caller === "anonymous") {
        // The forwarded request meets the login redirect of the proxy: not an answer of the action.
        expect(text).toBe("{}");
      } else {
        // The action ran on its own page, for a technician, and refused.
        expect(text).toContain(MESSAGES.forbidden);
      }
      expect(text).not.toContain(world.token);
      expect(await readCustomersNamed(`${world.token} Vervalst`)).toEqual([]);
      expect(await snapshot(world)).toEqual(before);
    });
  }
});
