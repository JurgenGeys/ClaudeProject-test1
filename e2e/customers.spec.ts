import { expect, type Page } from "@playwright/test";

import { PROBLEM } from "./support/problem";
import { test as base } from "./support/test";
import { signIn } from "./support/sign-in";
import { BACKOFFICE, TECHNICIAN, type TestUser } from "./support/test-users";
import {
  countTasksOfCustomersNamed,
  createCustomer,
  createTasksWithStatus,
  ensureUser,
  readAuditEventsSince,
  readCustomersNamed,
  readDatabaseNow,
  readTaskByNumber,
  removeCustomersNamed,
  removeTasksOf,
  removeUser,
} from "./support/users";

const NOT_FOR_YOU = "Deze pagina is niet voor jou bedoeld";

type Fixtures = {
  /** A technician of this test only, with a name that no other test uses. Removed afterwards. */
  technician: TestUser;
  /** A text that only the customers of this test contain; they and their tasks are removed afterwards. */
  token: string;
};

const test = base.extend<Fixtures>({
  technician: async ({}, run, testInfo) => {
    const random = Math.random().toString(36).slice(2, 8);
    const user: TestUser = {
      email: `e2e-customers-${testInfo.project.name}-${Date.now()}-${random}@example.com`,
      fullName: `Klaas Klant ${random}`,
      role: "technician",
    };
    await ensureUser(user);
    await run(user);
    await removeTasksOf(user.email);
    await removeUser(user.email);
  },
  token: async ({}, run, testInfo) => {
    const token = `Zqxe2e${testInfo.project.name}${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
    await run(token);
    await removeCustomersNamed(token);
  },
});

/** Signs in as backoffice and waits for the session: `signIn` itself does not wait for the result. */
async function signInAsBackoffice(page: Page): Promise<void> {
  await signIn(page, BACKOFFICE);
  await expect(page).toHaveURL("/tasks");
}

/** Opens a page with a form and waits until React took the page over (the button does nothing before). */
async function openCustomerForm(page: Page, path: string, heading: string): Promise<void> {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  await page.locator('form[data-hydrated="true"]:visible').waitFor();
}

/** Searches in the customer list (B5), a plain GET form, and waits for the new URL. */
async function searchList(page: Page, text: string): Promise<void> {
  await page.getByRole("searchbox", { name: "Zoeken" }).fill(text);
  await page.getByRole("button", { name: "Zoeken", exact: true }).click();
  await expect(page).toHaveURL(/\/customers\?q=/);
}

test.describe("the customer list (B5)", () => {
  test("lists and searches customers by name, city and phone number, with the number of tasks", async ({
    page,
    token,
    technician,
  }) => {
    const bakkerij = await createCustomer(`${token} Bakkerij`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
      phone: "014 41 22 87",
    });
    await createCustomer(`${token} Slagerij`, BACKOFFICE.email, {
      street: "Dorp 4",
      postalCode: "2381",
      city: "Weelde",
      phone: "0485 33 19 08",
    });
    await createTasksWithStatus(technician.email, BACKOFFICE.email, bakkerij, [
      { status: "completed", scheduledDate: "2029-09-04" },
      { status: "assigned", scheduledDate: "2030-03-15" },
      { status: "cancelled", scheduledDate: "2030-05-02" },
    ]);

    await signInAsBackoffice(page);
    await page.goto("/customers");
    await expect(page.getByRole("heading", { level: 1, name: "Klanten" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Nieuwe klant" })).toBeVisible();

    await test.step("a search on the unique text finds both, sorted by name", async () => {
      await searchList(page, token);
      await expect(page.getByRole("link", { name: `${token} Bakkerij` })).toBeVisible();
      await expect(page.getByRole("link", { name: `${token} Slagerij` })).toBeVisible();
    });

    await test.step("the line shows the address, the phone number and the tasks", async () => {
      // On a laptop a table row, on a phone a card: both show the same facts as text, and only
      // one of them is visible.
      await expect(
        page.locator("text=Gasthuisstraat 23, 2300 Turnhout >> visible=true"),
      ).toBeVisible();
      await expect(page.locator("text=014 41 22 87 >> visible=true")).toBeVisible();
      // Three tasks, but "last task" is the latest one that was carried out (the completed one).
      await expect(page.locator("text=/04\\/09\\/2029/ >> visible=true")).toBeVisible();
      await expect(page.locator("text=/(15\\/03|02\\/05)\\/2030/ >> visible=true")).toHaveCount(0);
    });

    await test.step("the phone number is found without the spaces", async () => {
      await searchList(page, "014412287");
      await expect(page.getByRole("link", { name: `${token} Bakkerij` })).toBeVisible();
      await expect(page.getByRole("link", { name: `${token} Slagerij` })).toHaveCount(0);
    });

    await test.step("and by city", async () => {
      await searchList(page, "weelde");
      await expect(page.getByRole("link", { name: `${token} Slagerij` })).toBeVisible();
      await expect(page.getByRole("link", { name: `${token} Bakkerij` })).toHaveCount(0);
    });

    await test.step("a search without a result says so and offers a way out", async () => {
      await searchList(page, `${token} bestaatniet`);
      await expect(
        page.getByText(`Geen klant gevonden voor '${token} bestaatniet'.`),
      ).toBeVisible();
      await page.getByRole("link", { name: "Alle klanten tonen" }).click();
      await expect(page).toHaveURL("/customers");
    });
  });

  test("a customer in the list opens his page", async ({ page, token }) => {
    await createCustomer(`${token} Bakkerij`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
    });
    await signInAsBackoffice(page);
    await page.goto(`/customers?q=${token}`);
    await page.getByRole("link", { name: `${token} Bakkerij` }).click();
    await expect(page).toHaveURL(/\/customers\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1, name: `${token} Bakkerij` })).toBeVisible();
  });
});

test.describe("a customer (B6)", () => {
  test("a new customer with mistakes is refused, and saved once corrected", async ({
    page,
    token,
  }) => {
    await signInAsBackoffice(page);
    await openCustomerForm(page, "/customers/new", "Nieuwe klant");

    await test.step("an empty name, a wrong postal code and a wrong e-mail address are refused", async () => {
      await page.getByLabel("Postcode").fill("23");
      await page.getByLabel("E-mail").fill("geen-mailadres");
      await page.getByRole("button", { name: "Klant bewaren" }).click();

      const summary = page.locator(PROBLEM).filter({ hasText: "De klant is niet bewaard" });
      await expect(summary).toHaveText(
        "De klant is niet bewaard. Verbeter de 3 gemarkeerde velden.",
      );
      await expect(summary).toBeFocused();
      await expect(page).toHaveURL("/customers/new");
      await expect(page.getByLabel(/^Naam/)).toHaveAttribute("aria-invalid", "true");
      await expect(page.getByLabel(/^Naam/)).toHaveAccessibleDescription(
        "Vul de naam van de klant in.",
      );
      await expect(page.getByLabel("Postcode")).toHaveAccessibleDescription(
        "Vul een geldige postcode in (4 cijfers).",
      );
      await expect(page.getByLabel("E-mail")).toHaveAccessibleDescription(
        "Dit e-mailadres is niet geldig. Controleer het of laat het leeg.",
      );
      // What was typed stays.
      await expect(page.getByLabel("Postcode")).toHaveValue("23");
      expect(await readCustomersNamed(token)).toEqual([]);
    });

    await test.step("corrected, it is saved and its page shows 'Klant bewaard.'", async () => {
      await page.getByLabel(/^Naam/).fill(`${token} Nieuw`);
      await page.getByLabel("Straat en nummer").fill("Nieuwstraat 7");
      await page.getByLabel("Postcode").fill("9000");
      await page.getByLabel("Gemeente").fill("Gent");
      await page.getByLabel("Telefoon").fill("0470 12 34 56");
      await page.getByLabel("E-mail").fill("info@nieuw.example");
      await page.getByLabel("Opmerkingen").fill("Sleutel bij de buren op nr. 14");
      await page.getByRole("button", { name: "Klant bewaren" }).click();

      await expect(page.getByRole("status").filter({ hasText: "Klant bewaard." })).toBeVisible();
      await expect(page).toHaveURL(/\/customers\/[0-9a-f-]{36}$/);
      await expect(page.getByRole("heading", { level: 1, name: `${token} Nieuw` })).toBeVisible();
      expect(await readCustomersNamed(token)).toMatchObject([
        {
          name: `${token} Nieuw`,
          street: "Nieuwstraat 7",
          postalCode: "9000",
          city: "Gent",
          phone: "0470 12 34 56",
          email: "info@nieuw.example",
          notes: "Sleutel bij de buren op nr. 14",
          createdByEmail: BACKOFFICE.email,
        },
      ]);
      await expect(page.getByText("Er zijn nog geen taken voor deze klant.")).toBeVisible();
    });
  });

  test("a customer can be changed; the location of his existing task stays as it was", async ({
    page,
    token,
    technician,
  }) => {
    const id = await createCustomer(`${token} Bakkerij`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
      phone: "014 41 22 87",
    });
    const [number] = await createTasksWithStatus(technician.email, BACKOFFICE.email, id, [
      { status: "assigned", scheduledDate: "2030-03-15", workType: "repair", city: "Gent" },
    ]);

    await signInAsBackoffice(page);
    await openCustomerForm(page, `/customers/${id}`, `${token} Bakkerij`);
    await expect(page.getByLabel("Gemeente")).toHaveValue("Turnhout");

    await page.getByLabel("Gemeente").fill("Retie");
    await page.getByLabel("Telefoon").fill("");
    await page.getByRole("button", { name: "Klant bewaren" }).click();

    await expect(page.getByRole("status").filter({ hasText: "Klant bewaard." })).toBeVisible();
    await expect(page.getByLabel("Gemeente")).toHaveValue("Retie");
    expect(await readCustomersNamed(token)).toMatchObject([
      { city: "Retie", phone: null, street: "Gasthuisstraat 23" },
    ]);
    // The task has its own location: it did not change.
    expect(await readTaskByNumber(number)).toMatchObject({
      locationCity: "Gent",
      customerCity: "Retie",
    });

    await test.step("a reload does not show the confirmation again", async () => {
      await page.reload();
      await expect(page.getByLabel("Gemeente")).toHaveValue("Retie");
      await expect(page.getByText("Klant bewaard.")).toHaveCount(0);
    });
  });

  test("the tasks of the customer are listed, cancelled ones too, and open the task", async ({
    page,
    token,
    technician,
  }) => {
    const id = await createCustomer(`${token} Bakkerij`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
    });
    const [planned, cancelled] = await createTasksWithStatus(
      technician.email,
      BACKOFFICE.email,
      id,
      [
        {
          status: "assigned",
          scheduledDate: "2030-03-15",
          workType: "maintenance",
          instructions: "Jaarlijks onderhoud\nTweede regel",
        },
        {
          status: "cancelled",
          scheduledDate: "2030-02-01",
          workType: "repair",
          instructions: "Toestel lekt",
        },
      ],
    );

    await signInAsBackoffice(page);
    await page.goto(`/customers/${id}`);
    const tasks = page.getByRole("region", { name: "Taken voor deze klant" });
    const items = tasks.getByRole("link");
    await expect(items).toHaveCount(2);
    // Newest planned day first.
    await expect(items.nth(0)).toContainText(`#${planned}`);
    await expect(items.nth(0)).toContainText("Onderhoud");
    await expect(items.nth(0)).toContainText(technician.fullName);
    await expect(items.nth(0)).toContainText("Jaarlijks onderhoud");
    await expect(items.nth(0)).not.toContainText("Tweede regel");
    await expect(items.nth(0)).toContainText("Toegewezen");
    await expect(items.nth(1)).toContainText(`#${cancelled}`);
    await expect(items.nth(1)).toContainText("Geannuleerd");

    await items.nth(0).click();
    await expect(page).toHaveURL(new RegExp(`/tasks/${planned}$`));
  });

  test("'Nieuwe taak voor deze klant' opens the task form with the customer and his address", async ({
    page,
    token,
  }) => {
    const id = await createCustomer(`${token} Bakkerij`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
      phone: "014 41 22 87",
    });
    await signInAsBackoffice(page);
    await page.goto(`/customers/${id}`);
    await page.getByRole("link", { name: "Nieuwe taak voor deze klant" }).click();
    await expect(page).toHaveURL(`/tasks/new?customer=${id}`);
    await expect(page.getByRole("heading", { level: 1, name: "Nieuwe taak" })).toBeVisible();
    // The page of the customer stays in the document, hidden, while the task form is shown; its
    // fields have the same labels, so look inside the visible form only.
    const form = page.locator('form[data-hydrated="true"]:visible');
    await form.waitFor();

    await expect(
      page.getByRole("region", { name: /^1\. Klant/ }).getByText(`${token} Bakkerij`),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Andere klant kiezen" })).toBeVisible();
    await expect(form.getByLabel("Straat en nummer")).toHaveValue("Gasthuisstraat 23");
    await expect(form.getByLabel("Postcode")).toHaveValue("2300");
    await expect(form.getByLabel("Gemeente")).toHaveValue("Turnhout");

    await page.getByRole("radio", { name: "Nazicht" }).check();
    await form.getByLabel("Instructies").fill("Nazicht koeling");
    await form.getByLabel(/^Datum/).fill("2030-03-15");
    await form.getByLabel(/^Startuur/).fill("09:00");
    await page.getByRole("button", { name: "Taak bewaren" }).click();
    await expect(page).toHaveURL(/\/tasks\/\d+(\?saved=1)?$/);

    expect(await countTasksOfCustomersNamed(token)).toBe(1);
  });

  test("an id that is not a customer gives the 'not found' page", async ({ page }) => {
    await signInAsBackoffice(page);
    for (const id of ["00000000-0000-4000-8000-000000000000", "geen-uuid"]) {
      await page.goto(`/customers/${id}`);
      await expect(
        page.getByRole("heading", { level: 1, name: "Deze klant bestaat niet (meer)." }),
      ).toBeVisible();
    }
  });
});

test.describe("phone numbers in the customer picker of the task form", () => {
  test("a number typed without spaces finds the customer", async ({ page, token }) => {
    await createCustomer(`${token} Bakkerij`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
      phone: "014 41 22 87",
    });
    await signInAsBackoffice(page);
    await page.goto("/tasks/new");
    await page.locator('form[data-hydrated="true"]:visible').waitFor();
    await page.getByLabel("Zoek een klant").fill("014412287");
    await expect(
      page
        .getByRole("list", { name: "Gevonden klanten" })
        .getByRole("button", { name: new RegExp(`${token} Bakkerij`) }),
    ).toBeVisible();
  });
});

const CUSTOMER_CHANGED = "Deze klant is intussen gewijzigd. Bekijk de klant opnieuw.";

test.describe("the invoicing details of a customer (B6)", () => {
  const NUMBER = "Ondernemingsnummer (btw-nummer)";
  const DIFFERS = "Het facturatieadres verschilt van het klantadres";

  test("US-65 AC-1, AC-4: a business is saved with a valid enterprise number only", async ({
    page,
    token,
  }) => {
    const id = await createCustomer(`${token} Bakkerij`, BACKOFFICE.email, {
      street: "Voorbeeldstraat 1",
      postalCode: "2300",
      city: "Turnhout",
    });
    await signInAsBackoffice(page);
    await openCustomerForm(page, `/customers/${id}`, `${token} Bakkerij`);
    await expect(page.getByLabel(NUMBER)).toHaveCount(0);

    await page.getByRole("radio", { name: "Onderneming" }).check();
    await page.getByLabel(NUMBER).fill("BE 0000.000.000");
    await page.getByRole("button", { name: "Klant bewaren" }).click();
    await expect(page.getByLabel(NUMBER)).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel(NUMBER)).toHaveAccessibleDescription(
      /Dit ondernemingsnummer klopt niet\. Vul het in zoals BE 0000\.000\.097\./,
    );
    expect(await readCustomersNamed(token)).toMatchObject([
      { customerKind: null, enterpriseNumber: null },
    ]);

    await page.getByLabel(NUMBER).fill("be0000000097");
    await page.getByRole("button", { name: "Klant bewaren" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Klant bewaard." })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Onderneming" })).toBeChecked();
    await expect(page.getByLabel(NUMBER)).toHaveValue("BE 0000.000.097");
    expect(await readCustomersNamed(token)).toMatchObject([
      { customerKind: "business", enterpriseNumber: "0000000097" },
    ]);
  });

  test("US-65: a private person with a billing address and a number in the package", async ({
    page,
    token,
  }) => {
    await signInAsBackoffice(page);
    await openCustomerForm(page, "/customers/new", "Nieuwe klant");
    await page.getByLabel(/^Naam/).fill(`${token} Nieuw`);
    await page.getByRole("radio", { name: "Particulier" }).check();
    await page.getByRole("checkbox", { name: DIFFERS }).check();
    const address = page.getByRole("group", { name: "Facturatieadres" });
    await address.getByLabel("Straat en nummer").fill("Voorbeeldstraat 3");
    await address.getByLabel("Postcode").fill("2200");
    await address.getByLabel("Gemeente").fill("Herentals");
    await page.getByLabel(/^Klantnummer in het boekhoudpakket/).fill("40241");
    await page.getByRole("button", { name: "Klant bewaren" }).click();

    await expect(page.getByRole("status").filter({ hasText: "Klant bewaard." })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: DIFFERS })).toBeChecked();
    expect(await readCustomersNamed(token)).toMatchObject([
      {
        street: null,
        customerKind: "private",
        enterpriseNumber: null,
        billingStreet: "Voorbeeldstraat 3",
        billingPostalCode: "2200",
        billingCity: "Herentals",
        packageCustomerNumber: "40241",
      },
    ]);
  });
});

test.describe("two people change the same customer (ADR-0003; issue #73)", () => {
  test("a form that was opened before a colleague saved is refused, keeps what was typed, and works after a reload", async ({
    page,
    newContext,
    baseURL,
    token,
  }) => {
    const id = await createCustomer(`${token} Bakkerij`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
      phone: "014 41 22 87",
    });
    const since = await readDatabaseNow();

    await signInAsBackoffice(page);
    await openCustomerForm(page, `/customers/${id}`, `${token} Bakkerij`);

    // The colleague opens the same customer on another device and saves a new phone number.
    const colleagueContext = await newContext({ baseURL });
    const colleague = await colleagueContext.newPage();
    await signInAsBackoffice(colleague);
    await openCustomerForm(colleague, `/customers/${id}`, `${token} Bakkerij`);
    await colleague.getByLabel("Telefoon").fill("0472 58 61 14");
    await colleague.getByRole("button", { name: "Klant bewaren" }).click();
    await expect(colleague.getByRole("status").filter({ hasText: "Klant bewaard." })).toBeVisible();

    // The first form still shows the old data. Saving it must not overwrite the new phone number.
    await page.getByLabel("Gemeente").fill("Retie");
    await page.getByRole("button", { name: "Klant bewaren" }).click();
    const alert = page.locator(PROBLEM).filter({ hasText: CUSTOMER_CHANGED });
    await expect(alert).toBeVisible();
    await expect(alert).toBeFocused();
    await expect(alert).not.toHaveAttribute("role");
    expect(await readCustomersNamed(token)).toMatchObject([
      { city: "Turnhout", phone: "0472 58 61 14" },
    ]);
    // What was typed is still there, so the user can copy it.
    await expect(page.getByLabel("Gemeente")).toHaveValue("Retie");

    await test.step("after a reload the form shows the colleague's change and saves", async () => {
      await alert.getByRole("button", { name: "Pagina herladen" }).click();
      await page.locator('form[data-hydrated="true"]:visible').waitFor();
      await expect(page.getByLabel("Telefoon")).toHaveValue("0472 58 61 14");
      await expect(page.getByLabel("Gemeente")).toHaveValue("Turnhout");
      await page.getByLabel("Gemeente").fill("Retie");
      await page.getByRole("button", { name: "Klant bewaren" }).click();
      await expect(page.getByRole("status").filter({ hasText: "Klant bewaard." })).toBeVisible();
      expect(await readCustomersNamed(token)).toMatchObject([
        { city: "Retie", phone: "0472 58 61 14" },
      ]);
    });

    await test.step("the audit log has the two saves that happened, and not the refused one", async () => {
      const events = (await readAuditEventsSince(since)).filter(
        (row) => row.action === "customer_updated" && row.object_id === id,
      );
      expect(events.map((row) => row.details)).toEqual([
        { changed_fields: ["phone"] },
        { changed_fields: ["city"] },
      ]);
    });
  });

  test("two saves at the same moment: one is saved, the other is told that the customer changed", async ({
    page,
    newContext,
    baseURL,
    token,
  }) => {
    const id = await createCustomer(`${token} Bakkerij`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
      phone: "014 41 22 87",
    });

    await signInAsBackoffice(page);
    await openCustomerForm(page, `/customers/${id}`, `${token} Bakkerij`);
    const colleagueContext = await newContext({ baseURL });
    const colleague = await colleagueContext.newPage();
    await signInAsBackoffice(colleague);
    await openCustomerForm(colleague, `/customers/${id}`, `${token} Bakkerij`);

    await page.getByLabel("Gemeente").fill("Retie");
    await colleague.getByLabel("Telefoon").fill("0472 58 61 14");
    await Promise.all([
      page.getByRole("button", { name: "Klant bewaren" }).click(),
      colleague.getByRole("button", { name: "Klant bewaren" }).click(),
    ]);

    // Each page ends with either the confirmation or the message, never both and never neither.
    const outcomes = await Promise.all(
      [page, colleague].map(async (candidate) => {
        const saved = candidate.getByRole("status").filter({ hasText: "Klant bewaard." });
        const refused = candidate.locator(PROBLEM).filter({ hasText: CUSTOMER_CHANGED });
        await expect(saved.or(refused)).toBeVisible();
        return (await refused.count()) === 1 ? "refused" : "saved";
      }),
    );
    expect([...outcomes].sort()).toEqual(["refused", "saved"]);

    // Exactly one of the two changes was saved; the other did not overwrite it.
    const [row] = await readCustomersNamed(token);
    const cityChanged = row.city === "Retie";
    const phoneChanged = row.phone === "0472 58 61 14";
    expect(cityChanged).not.toBe(phoneChanged);
  });
});

test.describe("access", () => {
  test("a technician does not get the customer screens", async ({ page, token }) => {
    const id = await createCustomer(`${token} Bakkerij`, BACKOFFICE.email, {
      street: "Dorp 4",
      postalCode: "2381",
      city: "Weelde",
    });
    await signIn(page, TECHNICIAN);
    await expect(page).toHaveURL("/my-tasks");
    for (const path of ["/customers", "/customers/new", `/customers/${id}`]) {
      await page.goto(path);
      await expect(page.getByText(NOT_FOR_YOU)).toBeVisible();
      await expect(page.getByText(`${token} Bakkerij`)).toHaveCount(0);
    }
  });
});
