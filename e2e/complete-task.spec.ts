import { expect, type Locator, type Page } from "@playwright/test";

import { expectNoViolations } from "./support/axe";
import { test as base } from "./support/test";
import { signIn, signInAs } from "./support/sign-in";
import { visible } from "./support/locators";
import { BACKOFFICE, type TestUser } from "./support/test-users";
import {
  createCustomer,
  createMaterial,
  createTasksWithStatus,
  deactivateMaterialBehindTheBack,
  ensureUser,
  reassignTask,
  readTaskCompletion,
  removeCustomersNamed,
  removeTasksOf,
  removeUser,
  resetTaskAsOffice,
  changeTaskInstructions,
} from "./support/users";

// T2 "Afmelden" and T3 "Taak afmelden" (BT-13) are phone screens: this file only runs on the
// phone project. Every test makes its own technicians, customer and tasks, and removes them
// afterwards. The office acts "behind the back" of an open page through the database.

type Fixtures = {
  technicians: { kevin: TestUser; jens: TestUser };
  token: string;
};

async function makeTechnician(prefix: string, name: string, project: string): Promise<TestUser> {
  const random = Math.random().toString(36).slice(2, 8);
  const user: TestUser = {
    email: `e2e-${prefix}-${project}-${Date.now()}-${random}@example.com`,
    fullName: `${name} ${random}`,
    role: "technician",
  };
  await ensureUser(user);
  return user;
}

const test = base.extend<Fixtures>({
  technicians: async ({}, run, testInfo) => {
    const kevin = await makeTechnician("done-a", "Kevin Afmeld", testInfo.project.name);
    const jens = await makeTechnician("done-b", "Jens Afmeld", testInfo.project.name);
    await run({ kevin, jens });
    for (const user of [kevin, jens]) {
      await removeTasksOf(user.email);
      await removeUser(user.email);
    }
  },
  token: async ({}, run, testInfo) => {
    const token = `Zqxdone${testInfo.project.name}${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
    await run(token);
    await removeCustomersNamed(token);
  },
});

test.beforeEach(({ isMobile }) => {
  test.skip(!isMobile, "T3 is a phone screen; it is tested on the phone viewport");
});

function brusselsToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Brussels",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function customerOf(token: string, name: string): Promise<string> {
  return createCustomer(`${token} ${name}`, BACKOFFICE.email, {
    street: "Gasthuisstraat 23",
    postalCode: "2300",
    city: "Turnhout",
  });
}

/** An Opgepikt task of this technician, planned today. */
async function pickedUpTask(token: string, name: string, technician: TestUser): Promise<number> {
  const customer = await customerOf(token, name);
  const [number] = await createTasksWithStatus(technician.email, BACKOFFICE.email, customer, [
    {
      status: "picked_up",
      scheduledDate: brusselsToday(),
      startTime: "08:00",
      pickedUpAt: new Date(),
    },
  ]);
  return number;
}

/**
 * Waits until React took over the form. The hour buttons only work after that (a tap before it is
 * lost, the hours stay 0u00 and the server refuses the form: the URL then stays on `/complete`,
 * issue #83); the submit button waits for it by itself, the hour buttons do not.
 */
async function waitUntilHydrated(page: Page): Promise<void> {
  await page.locator('form[data-hydrated="true"]:visible').waitFor();
}

/** Signs in, waits for the redirect (a goto before it can cancel the sign-in), opens the T3 page. */
async function signInAndOpenComplete(page: Page, user: TestUser, number: number): Promise<void> {
  await signIn(page, user);
  await expect(page).toHaveURL("/my-tasks");
  await page.goto(`/my-tasks/${number}/complete`);
  await expect(page).toHaveURL(`/my-tasks/${number}/complete`);
  await expect(page.getByRole("heading", { level: 1, name: "Taak afmelden" })).toBeVisible();
  await waitUntilHydrated(page);
}

const more = (page: Page) => visible(page.getByRole("button", { name: "Kwartier meer" }));
const less = (page: Page) => visible(page.getByRole("button", { name: "Kwartier minder" }));
const submit = (page: Page) =>
  visible(page.getByRole("button", { name: /^(Taak afmelden|Bezig met afmelden)/ }));
const hoursValue = (page: Page) => visible(page.getByTestId("hours-value"));
const notes = (page: Page) => visible(page.getByLabel(/Notities/));
const problem = (page: Page, text: string) =>
  visible(page.locator("#complete-problem").filter({ hasText: text }));

async function expectTapTarget(locator: Locator): Promise<void> {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(box!.width).toBeGreaterThanOrEqual(44);
}

/** Taps "Taak afmelden" once the page is ready (the button is disabled until React took over). */
async function send(page: Page): Promise<void> {
  await expect(submit(page)).toBeEnabled();
  await submit(page).click();
}

test.describe("Afmelden (T2 and T3)", () => {
  test("US-05 AC-1, AC-2, AC-3, AC-4, AC-5, US-60 AC-3: from the card 'Bezig' to a finished task with its hours", async ({
    page,
    token,
    technicians: { kevin },
  }) => {
    const number = await pickedUpTask(token, "Bakkerij", kevin);
    await signIn(page, kevin);
    await expect(page).toHaveURL("/my-tasks");

    await test.step("the card says how to finish, and leads to T2 with a big Afmelden", async () => {
      const busy = page.getByRole("region", { name: "Bezig" });
      await expect(busy).toContainText("tik om af te melden");
      await busy.getByRole("link").click();
      await expect(page).toHaveURL(`/my-tasks/${number}`);
      const status = visible(page.getByRole("status")).filter({ hasText: "Opgepikt om" });
      await expect(status).toContainText("Meld af als je klaar bent.");
      await expect(visible(page.getByText("Tik hierop als het werk klaar is."))).toBeVisible();
      const button = visible(page.getByRole("link", { name: "Afmelden", exact: true }));
      await expectTapTarget(button);
      await button.click();
      await expect(page).toHaveURL(`/my-tasks/${number}/complete`);
    });

    await test.step("T3 shows number, customer and the help text; hours start on 0u00", async () => {
      await expect(page.getByRole("heading", { level: 1, name: "Taak afmelden" })).toBeVisible();
      await waitUntilHydrated(page);
      await expect(
        visible(page.getByText(`Taak #${number} · ${token} Bakkerij · vandaag 08:00`)),
      ).toBeVisible();
      await expect(
        visible(page.getByText("Enkel de tijd bij de klant. De verplaatsing telt niet mee.")),
      ).toBeVisible();
      await expect(hoursValue(page)).toHaveText("0u00");
      await expect(less(page)).toBeDisabled();
      for (const target of [more(page), less(page)]) {
        await expectTapTarget(target);
      }
      for (const name of ["0u30", "1u00", "1u30", "2u00"]) {
        await expectTapTarget(visible(page.getByRole("button", { name, exact: true })));
      }
      await expectTapTarget(submit(page));
    });

    await test.step("Taak afmelden without hours: the summary has the focus and the field message shows", async () => {
      await send(page);
      const summary = problem(page, "Vul de gewerkte uren in om af te melden.");
      await expect(summary).toBeFocused();
      await expect(
        visible(page.getByText("Vul de gewerkte uren in. Dat moet minstens 0u15 zijn.")),
      ).toBeVisible();
      expect((await readTaskCompletion(number)).status).toBe("picked_up");
    });

    await test.step("the stepper goes per quarter; the screen reader value is spoken", async () => {
      await more(page).click();
      await expect(hoursValue(page)).toHaveText("0u15");
      await expect(visible(page.locator("output"))).toContainText("15 minuten");
      await more(page).click();
      await more(page).click();
      await more(page).click();
      await more(page).click();
      await expect(hoursValue(page)).toHaveText("1u15");
      await expect(visible(page.locator("output"))).toContainText("1 uur 15 minuten");
      await less(page).click();
      await expect(hoursValue(page)).toHaveText("1u00");
      await visible(page.getByRole("button", { name: "1u30", exact: true })).click();
      await expect(hoursValue(page)).toHaveText("1u30");
    });

    await test.step("a note that is too long gives the message under the note, and keeps the hours", async () => {
      await notes(page).fill("x".repeat(2001));
      await send(page);
      await expect(
        visible(page.getByText("Je notitie is te lang. Houd het korter dan 2000 tekens.")),
      ).toBeVisible();
      await expect(hoursValue(page)).toHaveText("1u30");
      expect((await readTaskCompletion(number)).status).toBe("picked_up");
    });

    await test.step("a valid form finishes the task: back on Mijn taken with the thanks", async () => {
      await notes(page).fill("Filter vervangen, toestel lekt licht");
      await send(page);
      await expect(page).toHaveURL("/my-tasks");
      await expect(
        visible(page.getByRole("status")).filter({ hasText: "Taak afgemeld." }),
      ).toHaveText("Taak afgemeld. Bedankt!");
      const stored = await readTaskCompletion(number);
      expect(stored.status).toBe("completed");
      expect(stored.completions).toHaveLength(1);
      expect(stored.completions[0]).toMatchObject({
        workedMinutes: 90,
        notes: "Filter vervangen, toestel lekt licht",
        completedByEmail: kevin.email.toLowerCase(),
      });
      // The task is no longer under Bezig.
      await expect(page.getByRole("region", { name: "Bezig" })).toHaveCount(0);
    });

    await test.step("the tab Afgewerkt lists it with his hours, and T2 shows his report", async () => {
      await page.getByRole("link", { name: "Afgewerkt" }).click();
      const item = visible(page.getByRole("link").filter({ hasText: `#${number}` }));
      await expect(item).toContainText("1u30");
      await item.click();
      await expect(page).toHaveURL(`/my-tasks/${number}`);
      const report = visible(page.getByRole("region", { name: "Jouw afmelding" }));
      await expect(report).toContainText("1u30");
      await expect(report).toContainText("Filter vervangen, toestel lekt licht");
      await expect(visible(page.getByRole("link", { name: "Afmelden", exact: true }))).toHaveCount(
        0,
      );
    });

    await test.step("T3 of a finished task leads to T2", async () => {
      await page.goto(`/my-tasks/${number}/complete`);
      await expect(page).toHaveURL(`/my-tasks/${number}`);
    });
  });

  test("the notice 'Taak afgemeld' does not come back after a reload", async ({
    page,
    token,
    technicians: { kevin },
  }) => {
    const number = await pickedUpTask(token, "Herlaad", kevin);
    await signInAndOpenComplete(page, kevin, number);
    await visible(page.getByRole("button", { name: "1u00", exact: true })).click();
    await send(page);
    await expect(page).toHaveURL("/my-tasks");
    await expect(
      visible(page.getByRole("status")).filter({ hasText: "Taak afgemeld." }),
    ).toBeVisible();
    await page.reload();
    await expect(page.getByText("Taak afgemeld. Bedankt!")).toHaveCount(0);
  });

  test("a second device finishing the same task with the same hours leaves one report", async ({
    newContext,
    page,
    token,
    technicians: { kevin },
  }) => {
    const number = await pickedUpTask(token, "Twee toestellen", kevin);
    await signInAndOpenComplete(page, kevin, number);
    await visible(page.getByRole("button", { name: "1u00", exact: true })).click();

    const second = await newContext({ ...test.info().project.use });
    try {
      const other = await second.newPage();
      await signInAndOpenComplete(other, kevin, number);
      await visible(other.getByRole("button", { name: "1u00", exact: true })).click();
      await send(other);
      await expect(other).toHaveURL("/my-tasks");
    } finally {
      await second.close();
    }

    // The first device still shows the form; sending it is a silent success.
    await send(page);
    await expect(page).toHaveURL("/my-tasks");
    await expect(
      visible(page.getByRole("status")).filter({ hasText: "Taak afgemeld." }),
    ).toBeVisible();
    const stored = await readTaskCompletion(number);
    expect(stored.completions).toHaveLength(1);
    expect(stored.completions[0].workedMinutes).toBe(60);
  });

  test("the office put the task back meanwhile: 'intussen gewijzigd', nothing is saved", async ({
    page,
    token,
    technicians: { kevin },
  }) => {
    const number = await pickedUpTask(token, "Teruggezet", kevin);
    await signInAndOpenComplete(page, kevin, number);
    await visible(page.getByRole("button", { name: "1u00", exact: true })).click();

    await resetTaskAsOffice(number);
    await send(page);

    const alert = problem(page, "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw.");
    await expect(alert).toBeVisible();
    await expect(alert).toBeFocused();
    const reload = alert.getByRole("button", { name: "Pagina herladen" });
    await expectTapTarget(reload);
    expect(await readTaskCompletion(number)).toMatchObject({ status: "assigned", completions: [] });

    // Looking again: the task is Toegewezen, so T2 offers Oppikken instead.
    await reload.click();
    await expect(page).toHaveURL(`/my-tasks/${number}`);
    await expect(
      visible(page.getByRole("button", { name: "Oppikken", exact: true })),
    ).toBeVisible();
  });

  test("the office edited the task meanwhile: 'intussen gewijzigd', the hours stay, and after reloading it works", async ({
    page,
    token,
    technicians: { kevin },
  }) => {
    const number = await pickedUpTask(token, "Gewijzigd", kevin);
    await signInAndOpenComplete(page, kevin, number);
    await visible(page.getByRole("button", { name: "2u00", exact: true })).click();
    await notes(page).fill("Mijn notitie");

    // The version of the task that the open form will send along.
    const version = visible(page.locator("form[data-hydrated]")).locator('input[name="version"]');
    const openedVersion = await version.inputValue();

    await changeTaskInstructions(number, "Nieuwe instructies");
    await send(page);
    const alert = problem(page, "Deze taak is intussen gewijzigd.");
    await expect(alert).toBeVisible();
    expect((await readTaskCompletion(number)).completions).toHaveLength(0);

    await alert.getByRole("button", { name: "Pagina herladen" }).click();
    await expect(problem(page, "intussen gewijzigd")).toHaveCount(0);
    // The message goes at once, the fresh data comes later: sending before it is there would send
    // the old version again, and the server would rightly refuse.
    await expect(version).not.toHaveValue(openedVersion);
    await expect(hoursValue(page)).toHaveText("2u00");
    await expect(notes(page)).toHaveValue("Mijn notitie");

    await send(page);
    await expect(page).toHaveURL("/my-tasks");
    expect((await readTaskCompletion(number)).completions[0]).toMatchObject({
      workedMinutes: 120,
      notes: "Mijn notitie",
    });
  });

  test("the task was given to a colleague meanwhile: the message, a way back, nothing saved", async ({
    page,
    token,
    technicians: { kevin, jens },
  }) => {
    const number = await pickedUpTask(token, "Collega", kevin);
    await signInAndOpenComplete(page, kevin, number);
    await visible(page.getByRole("button", { name: "1u00", exact: true })).click();

    await resetTaskAsOffice(number);
    await reassignTask(number, jens.email);
    await send(page);

    const alert = problem(page, "Deze taak is niet meer aan jou toegewezen.");
    await expect(alert).toBeVisible();
    await expect(alert).toBeFocused();
    const back = alert.getByRole("link", { name: "Terug naar mijn taken" });
    await expectTapTarget(back);
    await expect(submit(page)).toHaveCount(0);
    expect((await readTaskCompletion(number)).completions).toHaveLength(0);
    await back.click();
    await expect(page).toHaveURL("/my-tasks");
  });

  test("US-05 AC-6: a colleague's task and a task that is not picked up give no form", async ({
    page,
    token,
    technicians: { kevin, jens },
  }) => {
    const theirs = await pickedUpTask(token, "Van Jens", jens);
    const customer = await customerOf(token, "Nog niet opgepikt");
    const [assigned] = await createTasksWithStatus(kevin.email, BACKOFFICE.email, customer, [
      { status: "assigned", scheduledDate: brusselsToday(), startTime: "09:00" },
    ]);
    await signIn(page, kevin);
    await expect(page).toHaveURL("/my-tasks");

    await page.goto(`/my-tasks/${theirs}/complete`);
    await expect(
      visible(
        page.getByRole("heading", {
          level: 1,
          name: "Deze taak bestaat niet of is niet aan jou toegewezen.",
        }),
      ),
    ).toBeVisible();
    await expect(submit(page)).toHaveCount(0);

    await page.goto(`/my-tasks/${assigned}/complete`);
    await expect(page).toHaveURL(`/my-tasks/${assigned}`);
    await expect(
      visible(page.getByRole("button", { name: "Oppikken", exact: true })),
    ).toBeVisible();
  });
});

const addButton = (page: Page) =>
  visible(page.getByRole("button", { name: "+ Materiaal toevoegen" }));
const materialDialog = (page: Page) => page.getByRole("dialog");

/** Opens the dialog, searches and chooses; the dialog then asks for the quantity. */
async function chooseMaterial(page: Page, name: string): Promise<void> {
  await addButton(page).click();
  const dialog = materialDialog(page);
  await dialog.getByLabel("Zoek materiaal").fill(name);
  await dialog.getByRole("button", { name }).click();
}

/** Back on Mijn taken with the thanks (the notice takes `?completed=1` out of the address). */
async function expectFinished(page: Page): Promise<void> {
  await expect(
    visible(page.getByRole("status")).filter({ hasText: "Taak afgemeld." }),
  ).toBeVisible();
}

/** No sideways scrolling and no zoom on a tap: inputs of at least 16 px. */
async function expectFitsPhone(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  for (const input of await materialDialog(page).locator("input:not([type=radio])").all()) {
    const size = await input.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(size).toBeGreaterThanOrEqual(16);
  }
}

/**
 * The price of the test (€ 9 876,54, in cents or written out), any amount in euro, or a field that
 * holds one. An answer without a charset can reach the test decoded twice: a "€" then reads "â‚¬"
 * (and "…" holds a "€" of its own, so a "€" only counts with a number behind it).
 */
const PRICE_TRACE = /987654|9876[.,]54|9Â?\s?876,54|(€|â‚¬)Â?\s?\d|unit_?price|unitPrice/i;

test.describe("Materialen bij het afmelden (T3 and T2)", () => {
  test("US-05 AC-7, US-60 AC-1, AC-6, AC-7, US-62 AC-2: the office adds a material, the technician registers it", async ({
    page,
    newContext,
    baseURL,
    token,
    technicians: { kevin },
  }) => {
    const material = `${token} Leiding`;
    const number = await pickedUpTask(token, "Materiaal", kevin);

    await test.step("the office adds the material in F1", async () => {
      const context = await newContext({ baseURL });
      try {
        const office = await context.newPage();
        await signInAs(office, BACKOFFICE, "/invoicing/prices");
        await office.locator('[data-hydrated="true"]:visible').first().waitFor();
        await office.getByRole("button", { name: "Materiaal toevoegen" }).click();
        const dialog = office.getByRole("dialog", { name: "Materiaal toevoegen" });
        await dialog.getByLabel(/Omschrijving/).fill(material);
        await dialog.getByRole("radio", { name: "meter" }).click();
        await dialog.getByLabel(/Verkoopprijs/).fill("12,50");
        await dialog.getByRole("button", { name: "Bewaren" }).click();
        await expect(dialog).toBeHidden();
      } finally {
        await context.close();
      }
    });

    await signInAndOpenComplete(page, kevin, number);
    await expectTapTarget(addButton(page));

    await test.step("search with a few letters, big rows, and the quantity with big buttons", async () => {
      await addButton(page).click();
      const dialog = materialDialog(page);
      await dialog.getByLabel("Zoek materiaal").fill(token.slice(-8));
      const result = dialog.getByRole("button", { name: material });
      await expectTapTarget(result);
      await expect(result).toContainText("per meter");
      await expectFitsPhone(page);
      await expectNoViolations(page, "T3 material dialog, search");
      await result.click();
      for (const name of ["Eén minder", "Eén meer", "Toevoegen", "Sluiten"]) {
        await expectTapTarget(dialog.getByRole("button", { name, exact: true }));
      }
      await dialog.getByLabel("Aantal (meter)").fill("0");
      await dialog.getByRole("button", { name: "Toevoegen", exact: true }).click();
      await expect(dialog.getByText("Vul een aantal groter dan 0 in.")).toBeVisible();
      await expectNoViolations(page, "T3 material dialog, wrong quantity");
      await dialog.getByLabel("Aantal (meter)").fill("1,5");
      await expectFitsPhone(page);
      await dialog.getByRole("button", { name: "Toevoegen", exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(visible(page.getByText("1,5 meter", { exact: true }))).toBeVisible();
    });

    await test.step("another material is typed in", async () => {
      await addButton(page).click();
      const dialog = materialDialog(page);
      await dialog.getByRole("button", { name: /Ander materiaal/ }).click();
      await dialog.getByRole("button", { name: "Toevoegen", exact: true }).click();
      await expect(dialog.getByText("Beschrijf het materiaal.")).toBeVisible();
      await expect(dialog.getByText("Kies een eenheid.")).toBeVisible();
      await expectNoViolations(page, "T3 other material, with messages");
      await dialog.getByLabel(/Omschrijving/).fill("Koperen bocht");
      await dialog.getByRole("radio", { name: "stuk" }).check();
      await dialog.getByRole("button", { name: "2", exact: true }).click();
      await dialog.getByRole("button", { name: "Toevoegen", exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(visible(page.getByText("2 stuks", { exact: true }))).toBeVisible();
    });

    await test.step("the list on T3, then finish", async () => {
      await expectTapTarget(visible(page.getByRole("button", { name: `Eén meer: ${material}` })));
      await expectNoViolations(page, "T3 with materials");
      await visible(page.getByRole("button", { name: "1u00", exact: true })).click();
      await send(page);
      await expectFinished(page);
    });

    await test.step("T2 shows them, read only", async () => {
      await page.goto(`/my-tasks/${number}`);
      const block = visible(page.getByRole("region", { name: "Jouw afmelding" }));
      await expect(block.getByRole("listitem")).toHaveText([
        `${material}1,5 meter`,
        "Koperen bocht2 stuks",
      ]);
      await expect(block.getByRole("button")).toHaveCount(0);
      await expectNoViolations(page, "T2 with materials");
    });
  });

  test("US-05 AC-7, US-60 AC-5: no price reaches the technician, not in the HTML and not in the data", async ({
    page,
    token,
    technicians: { kevin },
  }) => {
    // € 9 876,54: a price that cannot be there by chance.
    const material = `${token} Duur`;
    await createMaterial(material, "piece", 987_654, BACKOFFICE.email);
    const number = await pickedUpTask(token, "Prijzen", kevin);

    // Pages, RSC data and action answers; not the scripts, which hold no data.
    const answers: Promise<string>[] = [];
    page.on("response", (response) => {
      const type = response.headers()["content-type"] ?? "";
      if (type.includes("text/html") || type.includes("text/x-component")) {
        answers.push(response.text().catch(() => ""));
      }
    });
    await signInAndOpenComplete(page, kevin, number);
    await chooseMaterial(page, material);
    await materialDialog(page).getByRole("button", { name: "Toevoegen", exact: true }).click();
    const pages = [await page.content()];
    await visible(page.getByRole("button", { name: "1u00", exact: true })).click();
    await send(page);
    await expectFinished(page);
    await page.goto(`/my-tasks/${number}`);
    await expect(visible(page.getByText(material))).toBeVisible();
    pages.push(await page.content());

    const seen = [...pages, ...(await Promise.all(answers))];
    // Not vacuous: the material itself is in what was looked at.
    expect(seen.some((text) => text.includes(material))).toBe(true);
    for (const text of seen) {
      expect(text).not.toMatch(PRICE_TRACE);
    }
  });

  test("US-60 AC-6: more than 20 matches: the first 20 and the sentence to type more (#409)", async ({
    page,
    token,
    technicians: { kevin },
  }) => {
    const name = (index: number) => `${token} Reeks ${String(index).padStart(2, "0")}`;
    for (let index = 1; index <= 21; index += 1) {
      await createMaterial(name(index), "piece", 100, BACKOFFICE.email);
    }
    const number = await pickedUpTask(token, "Veel", kevin);
    await signInAndOpenComplete(page, kevin, number);
    await addButton(page).click();
    const dialog = materialDialog(page);
    const results = dialog.getByRole("listitem");
    const more = dialog.getByText("Er zijn meer resultaten. Typ meer letters.");

    await dialog.getByLabel("Zoek materiaal").fill(`${token} Reeks`);
    await expect(results).toHaveCount(20);
    await expect(more).toBeVisible();
    await expect(dialog.getByRole("button", { name: name(21) })).toHaveCount(0);
    await expectNoViolations(page, "T3 material dialog, more results");

    await dialog.getByLabel("Zoek materiaal").fill(name(21));
    await expect(results).toHaveCount(1);
    await expect(more).toHaveCount(0);
  });

  test("US-60 AC-1: a material that is switched off meanwhile is refused, and nothing is lost", async ({
    page,
    token,
    technicians: { kevin },
  }) => {
    const material = `${token} Weg`;
    const id = await createMaterial(material, "piece", 100, BACKOFFICE.email);
    const number = await pickedUpTask(token, "Uitgeschakeld", kevin);
    await signInAndOpenComplete(page, kevin, number);
    await chooseMaterial(page, material);
    await materialDialog(page).getByRole("button", { name: "Toevoegen", exact: true }).click();
    await visible(page.getByRole("button", { name: "1u00", exact: true })).click();
    await notes(page).fill("Blijft staan");
    await deactivateMaterialBehindTheBack(id);
    await send(page);

    await expect(problem(page, `${material} is intussen uit de lijst gehaald.`)).toBeFocused();
    await expect(hoursValue(page)).toHaveText("1u00");
    await expect(notes(page)).toHaveValue("Blijft staan");
    await expect(visible(page.getByText("1 stuk", { exact: true }))).toBeVisible();
    expect((await readTaskCompletion(number)).status).toBe("picked_up");
    await expectNoViolations(page, "T3 with a refused material");
  });
});
