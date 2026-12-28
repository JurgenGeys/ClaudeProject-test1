import { expect, type Page } from "@playwright/test";

import { expectNoViolations } from "./support/axe";
import { visible } from "./support/locators";
import { signInAs } from "./support/sign-in";
import { test } from "./support/test";
import { BACKOFFICE } from "./support/test-users";
import { readAuditEventsSince, readDatabaseNow } from "./support/users";

// F1 "Prijzen" (BT-F03). A price can never be removed again, so every test makes materials with a
// name of its own, and the hourly rate (one for everybody, also for parallel tests) is only
// judged by what its history keeps.

async function openPrices(page: Page): Promise<void> {
  await signInAs(page, BACKOFFICE, "/invoicing/prices");
  await page.locator('[data-hydrated="true"]:visible').first().waitFor();
}

const uniqueName = (project: string) =>
  `E2E ${project} ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

/** The row (laptop) or card (phone) of one material. */
const materialRow = (page: Page, name: string) =>
  visible(page.locator("tr, li").filter({ hasText: name }));

async function addMaterial(page: Page, name: string, price: string): Promise<void> {
  await page.getByRole("button", { name: "Materiaal toevoegen" }).click();
  const dialog = page.getByRole("dialog", { name: "Materiaal toevoegen" });
  await dialog.getByLabel(/Omschrijving/).fill(name);
  await dialog.getByRole("radio", { name: "meter" }).click();
  await dialog.getByLabel(/Verkoopprijs/).fill(price);
  await dialog.getByRole("button", { name: "Bewaren" }).click();
  await expect(dialog).toBeHidden();
}

test("US-62 AC-8: a wrong price is refused; US-74 AC-2: old and new price stay, the log has no amounts", async ({
  page,
}, testInfo) => {
  const name = uniqueName(testInfo.project.name);
  const since = await readDatabaseNow();
  await openPrices(page);

  await page.getByRole("button", { name: "Materiaal toevoegen" }).click();
  const add = page.getByRole("dialog", { name: "Materiaal toevoegen" });
  await add.getByRole("button", { name: "Bewaren" }).click();
  await expect(add.getByText("Vul een omschrijving in.")).toBeVisible();
  await expect(add.getByText("Kies een eenheid.")).toBeVisible();
  await expectNoViolations(page, "F1 add material, with messages");

  await add.getByLabel(/Omschrijving/).fill(name);
  await add.getByRole("radio", { name: "meter" }).click();
  await add.getByLabel(/Verkoopprijs/).fill("12,505");
  await add.getByRole("button", { name: "Bewaren" }).click();
  await expect(add.getByText("Gebruik hoogstens 2 cijfers na de komma.")).toBeVisible();
  await add.getByLabel(/Verkoopprijs/).fill("10000,01");
  await add.getByRole("button", { name: "Bewaren" }).click();
  await expect(add.getByText(/De prijs mag hoogstens/)).toBeVisible();
  await add.getByLabel(/Verkoopprijs/).fill("1 250,50");
  await add.getByRole("button", { name: "Bewaren" }).click();
  await expect(add).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "Materiaal toegevoegd." })).toBeVisible();
  await expect(materialRow(page, name)).toContainText("1 250,50");

  await materialRow(page, name).getByRole("button", { name: "Prijs wijzigen" }).click();
  const change = page.getByRole("dialog", { name: `Prijs wijzigen: ${name}` });
  await expectNoViolations(page, "F1 change price");
  await change.getByLabel(/Nieuwe prijs/).fill("13,10");
  await change.getByLabel(/Geldig vanaf/).fill("2099-03-02");
  await change.getByRole("button", { name: "Bewaren" }).click();
  await expect(change).toBeHidden();
  await expect(materialRow(page, name)).toContainText("vanaf ma 02/03/2099");

  await materialRow(page, name).getByRole("button", { name: "Prijsgeschiedenis" }).click();
  const history = page.getByRole("dialog", { name: `Prijsgeschiedenis: ${name}` });
  await expect(history.getByRole("row")).toHaveCount(3);
  await expect(history.getByRole("row").nth(1)).toContainText("13,10");
  await expect(history.getByRole("row").nth(2)).toContainText("1 250,50");
  await expect(history.getByRole("row").nth(2)).toContainText(BACKOFFICE.fullName);
  await expectNoViolations(page, "F1 price history");

  const events = (await readAuditEventsSince(since)).filter(
    (event) => event.action === "price_changed",
  );
  expect(events.length).toBeGreaterThan(0);
  // No amounts: the event says only that a price changed.
  expect(events.map((event) => event.details)).toEqual(events.map(() => null));
});

test("US-62: a material is edited with a fixed unit, switched off and on again", async ({
  page,
}, testInfo) => {
  const name = uniqueName(testInfo.project.name);
  await openPrices(page);
  await addMaterial(page, name, "2,40");

  await materialRow(page, name).getByRole("button", { name: "Bewerken" }).click();
  const edit = page.getByRole("dialog", { name: "Materiaal bewerken" });
  await expect(edit.getByRole("radio")).toHaveCount(0);
  await expect(edit).toContainText("De eenheid kan niet wijzigen");
  await expectNoViolations(page, "F1 edit material");
  await edit.getByLabel(/Artikelcode/).fill("E2E-01");
  await edit.getByRole("button", { name: "Bewaren" }).click();
  await expect(edit).toBeHidden();
  await expect(materialRow(page, name)).toContainText("E2E-01");

  await page.getByLabel("Zoeken").fill(name);
  await materialRow(page, name).getByRole("button", { name: "Uitschakelen" }).click();
  const off = page.getByRole("dialog", { name: `${name} uitschakelen?` });
  await expectNoViolations(page, "F1 switch off");
  await off.getByRole("button", { name: "Uitschakelen" }).click();
  await expect(off).toBeHidden();
  await expect(page.getByText(`Geen materiaal gevonden voor '${name}'.`)).toBeVisible();

  await page.getByRole("tab", { name: /^Uitgeschakeld/ }).click();
  await materialRow(page, name).getByRole("button", { name: "Inschakelen" }).click();
  const on = page.getByRole("dialog", { name: `${name} opnieuw inschakelen?` });
  await expectNoViolations(page, "F1 switch on");
  await on.getByRole("button", { name: "Inschakelen" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("tab", { name: /^Actief/ }).click();
  await expect(materialRow(page, name)).toBeVisible();
  await expectNoViolations(page, "F1 list");
});

test("US-62 AC-9: an hourly rate of € 0,00 is only saved after the warning", async ({ page }) => {
  await openPrices(page);
  await page.getByRole("button", { name: /^Uurtarief (instellen|wijzigen)$/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/Nieuw uurtarief/).fill("0");
  // A day in the past is refused, with or without a start date of the invoicing.
  await dialog.getByLabel(/Geldig vanaf/).fill("2000-01-02");
  await dialog.getByRole("button", { name: "Bewaren" }).click();
  await expect(dialog.getByText(/^'Geldig vanaf' mag niet vóór/)).toBeVisible();
  await expectNoViolations(page, "F1 rate, date too early");

  // Far in the future: it never becomes the rate of today for the other tests.
  await dialog.getByLabel(/Geldig vanaf/).fill("2099-01-02");
  await dialog.getByLabel(/Nieuw uurtarief/).fill("0");
  await dialog.getByRole("button", { name: "Bewaren" }).click();

  await expect(dialog.getByRole("alert")).toHaveText(
    "Een uurtarief van € 0,00 betekent dat alle arbeid gratis aangerekend wordt. Toch bewaren?",
  );
  await expect(dialog.getByRole("button", { name: "Terug" })).toBeFocused();
  await expectNoViolations(page, "F1 rate, zero warning");
  await dialog.getByRole("button", { name: "Toch bewaren" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "Uurtarief bewaard:" })).toBeVisible();

  // Now there is a rate for sure, so this is the dialog that changes it, without the warning.
  await page.getByRole("button", { name: "Uurtarief wijzigen" }).click();
  await expect(page.getByRole("dialog", { name: "Uurtarief wijzigen" })).toBeVisible();
  await expectNoViolations(page, "F1 change rate");
});

test("US-62: an empty search, and a material that a colleague switched off meanwhile", async ({
  page,
}, testInfo) => {
  const name = uniqueName(testInfo.project.name);
  await openPrices(page);
  await addMaterial(page, name, "9,75");

  await page.getByLabel("Zoeken").fill(`${name} bestaat niet`);
  await expect(page.getByText(/^Geen materiaal gevonden voor/)).toBeVisible();
  await expectNoViolations(page, "F1 nothing found");
  await page.getByLabel("Zoeken").fill(name);

  await materialRow(page, name).getByRole("button", { name: "Bewerken" }).click();
  const edit = page.getByRole("dialog", { name: "Materiaal bewerken" });

  const colleague = await page.context().newPage();
  await colleague.goto("/invoicing/prices");
  await colleague.locator('[data-hydrated="true"]:visible').first().waitFor();
  await materialRow(colleague, name).getByRole("button", { name: "Uitschakelen" }).click();
  const off = colleague.getByRole("dialog", { name: `${name} uitschakelen?` });
  await off.getByRole("button", { name: "Uitschakelen" }).click();
  await expect(off).toBeHidden();
  await colleague.close();

  await edit.getByRole("button", { name: "Bewaren" }).click();
  await expect(edit).toContainText("De prijslijst is intussen gewijzigd.");
  await expect(edit.getByRole("button", { name: "Pagina herladen" })).toBeVisible();
  await expectNoViolations(page, "F1 changed meanwhile");
  await edit.getByRole("button", { name: "Pagina herladen" }).click();
  await expect(page.getByRole("tab", { name: /^Uitgeschakeld/ })).toBeVisible();
});
