import { expect, type Page } from "@playwright/test";

import { test } from "../support/test";
import { signInAs } from "../support/sign-in";
import { BACKOFFICE, TECHNICIAN } from "../support/test-users";

import {
  measurePage,
  readVolumeSubjects,
  recordTiming,
  type PageTiming,
  type VolumeSubjects,
} from "./support";

// How fast the pages open on the volume data (250 000 tasks, 3 000 customers, 10 years), in a real
// browser against the production build: the time until the first row of data is on screen, the
// median of five loads after a warm-up. The limits are generous (a slow CI runner, a cold cache);
// they fail on a real regression, such as a page that starts reading every task, not on noise.
// The numbers go to `test-results/volume/e2e-timings.md` and to the summary of the CI job.

/** Median time until data is on screen, per page. */
const READY_LIMIT_MS = 3000;
/** The slowest of the five loads. */
const SLOWEST_LIMIT_MS = 6000;
/** Pages that are known to be heavier (a long list on one page, a period over two tables). */
const HEAVY_READY_LIMIT_MS = 6000;
const HEAVY_SLOWEST_LIMIT_MS = 12_000;

let subjects: VolumeSubjects;
test.beforeAll(async () => {
  subjects = await readVolumeSubjects();
});

function expectFast(timing: PageTiming, heavy = false) {
  const ready = heavy ? HEAVY_READY_LIMIT_MS : READY_LIMIT_MS;
  const slowest = heavy ? HEAVY_SLOWEST_LIMIT_MS : SLOWEST_LIMIT_MS;
  expect(
    timing.readyMedianMs,
    `${timing.name}: median ${Math.round(timing.readyMedianMs)} ms`,
  ).toBeLessThan(ready);
  expect(
    timing.readyMaxMs,
    `${timing.name}: slowest ${Math.round(timing.readyMaxMs)} ms`,
  ).toBeLessThan(slowest);
}

/** The first task in the table (laptop): a link such as "#1042". */
const firstTask = (page: Page) => page.getByRole("link", { name: /#\d+/ }).first();

/**
 * The first-level heading of a page that exists: the "does not exist" page has a heading as well,
 * and measuring that one would make a missing subject look like a fast page.
 */
const foundHeading = (page: Page) =>
  page.getByRole("heading", { level: 1 }).filter({ hasNotText: /bestaat niet/ });

test.describe("backoffice on a laptop", () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(isMobile, "measured on the laptop");
    await signInAs(page, BACKOFFICE);
  });

  test("task overview, default tab (Actief)", async ({ page }) => {
    expectFast(await measurePage(page, "Takenoverzicht, Actief", "/tasks", firstTask(page)));
  });

  test("task overview, tab Gefactureerd (the biggest list)", async ({ page }) => {
    expectFast(
      await measurePage(
        page,
        "Takenoverzicht, Gefactureerd",
        "/tasks?status=invoiced",
        firstTask(page),
      ),
    );
  });

  test("task overview, Gefactureerd: the notice of the upper limit and a page far beyond it", async ({
    page,
  }) => {
    expectFast(
      await measurePage(
        page,
        "Takenoverzicht, Gefactureerd, pagina 4000",
        "/tasks?status=invoiced&page=4000",
        firstTask(page),
      ),
    );
    await expect(page.getByRole("status").filter({ hasText: "Er zijn meer dan" })).toContainText(
      "Er zijn meer dan 2 000 taken in dit overzicht. Kies een kortere periode of een filter.",
    );
    await expect(page.getByRole("navigation", { name: "Paginering" })).toContainText(
      "van de eerste 2 000 (pagina 40 van 40)",
    );
  });

  test("task overview, Gefactureerd for one month", async ({ page }) => {
    const { from, to } = subjects.month;
    expectFast(
      await measurePage(
        page,
        "Takenoverzicht, Gefactureerd, één maand",
        `/tasks?status=invoiced&from=${from}&to=${to}`,
        firstTask(page),
      ),
    );
  });

  test("task overview, all tasks of one year (a known heavy period filter)", async ({ page }) => {
    const { from, to } = subjects.year;
    expectFast(
      await measurePage(
        page,
        "Takenoverzicht, Alle, één jaar",
        `/tasks?status=all&from=${from}&to=${to}`,
        firstTask(page),
      ),
      true,
    );
  });

  test("customer list, first page", async ({ page }) => {
    expectFast(
      await measurePage(
        page,
        "Klantenlijst",
        "/customers",
        page.locator("table a[href^='/customers/']").first(),
      ),
    );
  });

  test("customer list, page 30 and a search", async ({ page }) => {
    const first = page.locator("table a[href^='/customers/']").first();
    expectFast(await measurePage(page, "Klantenlijst, pagina 30", "/customers?page=30", first));
    expectFast(await measurePage(page, "Klantenlijst, zoeken", "/customers?q=peeters", first));
  });

  test("task detail", async ({ page }) => {
    expectFast(
      await measurePage(page, "Taakdetail", `/tasks/${subjects.taskNumber}`, foundHeading(page)),
    );
  });

  test("customer detail of the customer with the most tasks (all tasks on one page)", async ({
    page,
  }) => {
    const timing = await measurePage(
      page,
      `Klantdetail, grootste klant (${subjects.bigCustomerTasks} taken)`,
      `/customers/${subjects.bigCustomerId}`,
      foundHeading(page),
    );
    expectFast(timing, true);
  });

  test("CSV export of one month", async ({ page }) => {
    const { from, to } = subjects.month;
    const path = `/tasks/export/download?from=${from}&to=${to}&scope=all`;
    // Warm-up, then the measured download; the session cookie of the page signs the request in.
    await page.request.get(path);
    const started = performance.now();
    const response = await page.request.get(path);
    const body = await response.body();
    const downloadMs = performance.now() - started;
    expect(response.status()).toBe(200);
    recordTiming({
      name: "CSV-export, één maand",
      path,
      downloadMs,
      bytes: body.length,
      lines: body.toString("utf8").split("\n").length - 1,
    });
    expect(downloadMs).toBeLessThan(HEAVY_READY_LIMIT_MS);
  });
});

test.describe("technician on a phone", () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(!isMobile, "measured on the phone");
    await signInAs(page, TECHNICIAN);
  });

  test("my tasks, Te doen", async ({ page }) => {
    expectFast(
      await measurePage(
        page,
        "Mijn taken, Te doen",
        "/my-tasks",
        page.locator("a[href^='/my-tasks/']").first(),
      ),
    );
  });

  test("my tasks, Afgewerkt (last 30 days of the busiest technician)", async ({ page }) => {
    expectFast(
      await measurePage(
        page,
        "Mijn taken, Afgewerkt",
        "/my-tasks?tab=done",
        page.locator("a[href^='/my-tasks/']").first(),
      ),
    );
  });
});
