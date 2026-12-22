import { expect } from "@playwright/test";

import { test as base } from "./support/test";
import { signIn } from "./support/sign-in";
import { BACKOFFICE, type TestUser } from "./support/test-users";
import {
  createBulkTasks,
  createCustomer,
  ensureUser,
  readProfileId,
  removeCustomersNamed,
  removeTasksOf,
  removeUser,
} from "./support/users";

// The upper limits (design B1 "Bovengrens" and B4): the overview shows at most the first 2 000
// tasks, and an export of more than 20 000 rows gives no file. Every test makes its own
// technician and customer, and uses a far-away year of its own per project, so nothing else
// ends up in the list or the file.

type Fixtures = { technician: TestUser & { id: string }; token: string; year: number };

const test = base.extend<Fixtures>({
  technician: async ({}, run, testInfo) => {
    const random = Math.random().toString(36).slice(2, 8);
    const user: TestUser = {
      email: `e2e-limit-${testInfo.project.name}-${Date.now()}-${random}@example.com`,
      fullName: `Lars Limiet ${random}`,
      role: "technician",
    };
    await ensureUser(user);
    await run({ ...user, id: await readProfileId(user.email) });
    await removeTasksOf(user.email);
    await removeUser(user.email);
  },
  token: async ({}, run, testInfo) => {
    const token = `Zqxlim${testInfo.project.name}${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
    await run(token);
    await removeCustomersNamed(token);
  },
  // Desktop and mobile run side by side: a year each (2040 and 2041), after the years that the
  // other end-to-end tests use (2026 to 2032), so nothing else ends up in the list or the file.
  year: async ({}, run, testInfo) => {
    await run(testInfo.project.name === "mobile" ? 2041 : 2040);
  },
});

const OVERVIEW_ADVICE = "Kies een kortere periode of een filter.";
const EXPORT_ADVICE = "Kies een kortere periode of enkel de nog te factureren taken.";

test.describe("the upper limits", () => {
  test("the overview shows the notice and only the first 2 000 tasks", async ({
    page,
    technician,
    token,
    year,
  }) => {
    test.setTimeout(180_000);
    const customerId = await createCustomer(`${token} Veel`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
    });
    await createBulkTasks(technician.email, BACKOFFICE.email, customerId, 2050, {
      status: "assigned",
      scheduledDate: `${year}-03-01`,
    });
    await signIn(page, BACKOFFICE);
    await expect(page).toHaveURL("/tasks");
    await page.goto(`/tasks?technician=${technician.id}&page=4000`);

    await expect(page.getByRole("status").filter({ hasText: "Er zijn meer dan" })).toContainText(
      `Er zijn meer dan 2 000 taken in dit overzicht. ${OVERVIEW_ADVICE}`,
    );
    const nav = page.getByRole("navigation", { name: "Paginering" });
    // The page far beyond the end is the last reachable one, not an empty list.
    await expect(nav).toContainText("Taken 1951 tot 2000 van de eerste 2 000 (pagina 40 van 40)");
    await expect(nav.getByRole("link", { name: "Volgende" })).toHaveCount(0);
  });

  test("an export of more than 20 000 rows gives a message and no file", async ({
    page,
    technician,
    token,
    year,
  }) => {
    test.setTimeout(240_000);
    const customerId = await createCustomer(`${token} Export`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
    });
    await createBulkTasks(technician.email, BACKOFFICE.email, customerId, 20_001, {
      status: "completed",
      scheduledDate: `${year}-03-01`,
      completedDay: `${year}-03-10`,
    });
    await signIn(page, BACKOFFICE);
    await expect(page).toHaveURL("/tasks");
    const exportPath = `/tasks/export/download?from=${year}-03-01&to=${year}-03-31&scope=completed`;

    // The route itself: a redirect to the export page, not a file. A request that is followed to
    // the end ends on the HTML page with `problem=toomany`, without `Content-Disposition`.
    const direct = await page.request.get(exportPath);
    expect(direct.url()).toContain("problem=toomany");
    expect(direct.headers()["content-type"]).toContain("text/html");
    expect(direct.headers()["content-disposition"]).toBeUndefined();

    // The page: the same through the form. The listener is set up right before the click, so a
    // download that the click starts is seen; the message shows that the answer has been handled.
    await page.goto(`/tasks/export?from=${year}-03-01&to=${year}-03-31&scope=completed`);
    await page.locator('form[data-hydrated="true"]').waitFor();
    let downloads = 0;
    page.on("download", () => (downloads += 1));
    await page.getByRole("button", { name: "Download" }).click();

    const form = page.getByRole("form", { name: "Exporteren" });
    await expect(form.getByRole("alert")).toContainText(
      `Er zijn meer dan 20 000 taken in deze periode. ${EXPORT_ADVICE}`,
    );
    await expect(page).toHaveURL(/problem=toomany/);
    expect(downloads).toBe(0);
  });
});
