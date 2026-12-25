import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { lockDepot } from "./support/depot-lock";
import { PROBLEM } from "./support/problem";
import { settle } from "./support/settle";
import { signIn } from "./support/sign-in";
import { test as base } from "./support/test";
import { BACKOFFICE, TECHNICIAN, type TestUser } from "./support/test-users";
import {
  ensureUser,
  readAuditEventsSince,
  readDatabaseNow,
  readDefaultStartTime,
  readProfileId,
  removeDepot,
  removeUser,
} from "./support/users";

const PATH = "/tasks/calendar/settings";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const CHANGED = "Deze instellingen zijn intussen gewijzigd. Bekijk ze opnieuw.";

async function openSettings(page: Page): Promise<void> {
  await signIn(page, BACKOFFICE);
  await expect(page).toHaveURL("/tasks");
  await page.goto(PATH);
  await expect(page.getByRole("heading", { level: 1, name: "Depot en startuur" })).toBeVisible();
  // The buttons do nothing until React has taken over both forms.
  await expect(page.locator('form[data-hydrated="true"]:visible')).toHaveCount(2);
}

async function expectNoViolations(page: Page, where: string): Promise<void> {
  await settle(page);
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(
    results.violations.map((violation) => `${violation.id}: ${violation.help}`),
    where,
  ).toEqual([]);
}

/**
 * A technician of this test only, on a database without a depot; both are removed afterwards.
 * A fixture and not `beforeEach`/`afterEach`: hooks also run around a skipped test, and would
 * then remove the depot while another project is using it.
 */
const test = base.extend<{ technician: TestUser }>({
  // Its own timeout: waiting for the depot of another project must not count against the test.
  technician: [
    async ({}, run, testInfo) => {
      const releaseDepot = await lockDepot();
      const random = Math.random().toString(36).slice(2, 8);
      const user: TestUser = {
        email: `e2e-depot-${testInfo.project.name}-${Date.now()}-${random}@example.com`,
        fullName: `Dirk Depot ${random}`,
        role: "technician",
      };
      await removeDepot();
      await ensureUser(user);
      await run(user);
      await removeDepot();
      await removeUser(user.email);
      await releaseDepot();
    },
    { timeout: 120_000 },
  ],
});

test.describe("Depot en startuur (B9)", () => {
  // The depot is one row for the whole application: only the desktop projects change it, one test
  // at a time (the fixture `technician` waits for it). The phone projects still scan the screen below.
  test.describe("changing", () => {
    test.describe.configure({ mode: "serial" });
    test.skip(({ isMobile }) => isMobile, "the depot is shared by all projects");

    test("the office sets the depot and a start time, with messages for mistakes", async ({
      page,
      technician,
    }) => {
      const since = await readDatabaseNow();
      await openSettings(page);
      const field = page.getByLabel(`Standaard startuur van ${technician.fullName}`);

      await test.step("without a depot the screen asks for it", async () => {
        await expect(page.getByText(/^Stel het adres van het depot in\./)).toBeVisible();
        await expectNoViolations(page, "empty depot");
      });

      await test.step("wrong values are refused and nothing is saved", async () => {
        await page.getByLabel("Postcode").fill("230");
        await page.getByRole("button", { name: "Depot bewaren" }).click();
        const summary = page.locator(PROBLEM).filter({ hasText: "Er is niets bewaard." });
        await expect(summary).toBeFocused();
        await expect(page.getByLabel("Postcode")).toHaveAccessibleDescription(
          "Vul een geldige postcode in (4 cijfers).",
        );
        await field.fill("07:40");
        await page.getByRole("button", { name: "Startuur bewaren" }).click();
        await expect(field).toHaveAttribute("aria-invalid", "true");
        await expect(field).toHaveAccessibleDescription(/Kies een uur per kwartier/);
        expect(await readDefaultStartTime(technician.email)).toBeNull();
        await expectNoViolations(page, "errors");
      });

      await test.step("the depot is saved", async () => {
        await page.getByLabel("Straat en nummer").fill("Industriepark 7");
        await page.getByLabel("Postcode").fill("2300");
        await page.getByLabel("Gemeente").fill("Turnhout");
        await page.getByRole("button", { name: "Depot bewaren" }).click();
        await expect(page.getByRole("status").filter({ hasText: "Depot bewaard." })).toBeVisible();
        await expect(page.getByText(/^Stel het adres van het depot in\./)).toHaveCount(0);
      });

      await test.step("the start time is saved and survives a reload", async () => {
        await field.fill("07:30");
        await page.getByRole("button", { name: "Startuur bewaren" }).click();
        await expect(
          page.getByRole("status").filter({ hasText: "Startuur bewaard voor 1 technieker." }),
        ).toBeVisible();
        expect(await readDefaultStartTime(technician.email)).toBe("07:30:00");
        await expectNoViolations(page, "saved");
        await page.reload();
        await expect(field).toHaveValue("07:30");
        await expect(page.getByLabel("Gemeente")).toHaveValue("Turnhout");
      });

      await test.step("the audit log has both changes, without address or time", async () => {
        const id = await readProfileId(technician.email);
        const events = await readAuditEventsSince(since);
        expect(
          events.filter((row) => row.object_id === id).map((row) => [row.action, row.details]),
        ).toEqual([["technician_start_time_updated", { scope: "default" }]]);
        expect(events.find((row) => row.action === "depot_updated")?.details).toEqual({
          changed_fields: ["street", "postal_code", "city"],
        });
      });
    });

    test("a page opened before a colleague saved does not overwrite his change", async ({
      page,
      newContext,
      baseURL,
      technician,
    }) => {
      await openSettings(page);
      const colleague = await (await newContext({ baseURL })).newPage();
      await openSettings(colleague);

      const name = `Standaard startuur van ${technician.fullName}`;
      await colleague.getByLabel(name).fill("08:00");
      await colleague.getByRole("button", { name: "Startuur bewaren" }).click();
      await expect(colleague.getByRole("status").filter({ hasText: "Startuur" })).toBeVisible();

      await page.getByLabel(name).fill("06:00");
      await page.getByRole("button", { name: "Startuur bewaren" }).click();
      const alert = page.locator(PROBLEM).filter({ hasText: CHANGED });
      await expect(alert).toBeFocused();
      expect(await readDefaultStartTime(technician.email)).toBe("08:00:00");

      await alert.getByRole("button", { name: "Pagina herladen" }).click();
      await expect(page.getByLabel(name)).toHaveValue("08:00");
    });
  });

  test("the screen has no accessibility violations", async ({ page }) => {
    await openSettings(page);
    await expectNoViolations(page, "B9");
  });

  test("a technician does not get the screen", async ({ page }) => {
    await signIn(page, TECHNICIAN);
    await expect(page).toHaveURL("/my-tasks");
    await page.goto(PATH);
    await expect(page.getByText("Deze pagina is niet voor jou bedoeld")).toBeVisible();
    await expect(page.getByRole("button", { name: "Depot bewaren" })).toHaveCount(0);
  });
});
