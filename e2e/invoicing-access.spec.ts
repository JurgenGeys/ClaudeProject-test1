import { expect } from "@playwright/test";

import { signInAs } from "./support/sign-in";
import { test } from "./support/test";
import { BACKOFFICE, TECHNICIAN } from "./support/test-users";

// The route group of the invoicing (BT-F02): the back office gets the menu, a technician gets the
// page "niet gevonden" on every address, as for one that does not exist. The detail addresses have
// no page yet (later build tasks) and must answer the same now.

const ADDRESSES = [
  "/invoicing",
  "/invoicing/proposals",
  "/invoicing/proposals/1042",
  "/invoicing/exports",
  "/invoicing/exports/3",
  "/invoicing/prices",
];

test("US-62 AC-6: a technician gets 'niet gevonden' on every address of the invoicing", async ({
  page,
}) => {
  await signInAs(page, TECHNICIAN);
  for (const address of ADDRESSES) {
    await page.goto(address);
    await expect(
      page.getByRole("heading", { level: 1, name: "Deze pagina bestaat (nog) niet" }),
      address,
    ).toBeVisible();
    // Nothing of the screen: not its heading, its menu or its name in the browser tab.
    await expect(page.getByRole("navigation"), address).toHaveCount(0);
    await expect(page.getByRole("heading"), address).toHaveCount(1);
    await expect(page, address).toHaveTitle(/Pagina niet gevonden/);
  }
});

test("the back office reaches the four screens of the invoicing through the menus", async ({
  page,
}) => {
  await signInAs(page, BACKOFFICE);
  await page
    .getByRole("navigation", { name: "Hoofdmenu" })
    .getByRole("link", { name: "Facturatie" })
    .click();

  const menu = page.getByRole("navigation", { name: "Facturatie" });
  for (const name of ["Voorstellen", "Exportbestanden", "Prijzen", "Te factureren"]) {
    await menu.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(menu.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    await expect(menu.locator('[aria-current="page"]')).toHaveCount(1);
  }
});
