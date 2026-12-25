import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

import { brusselsDay } from "./support/authorization-support";
import { settle } from "./support/settle";
import { signInAs } from "./support/sign-in";
import { test as base } from "./support/test";
import { BACKOFFICE, TECHNICIAN, type TestUser } from "./support/test-users";
import {
  createCustomer,
  createOpenTask,
  createTasksWithStatus,
  ensureUser,
  readProfileId,
  removeCustomersNamed,
  removeTasksOf,
  removeUser,
  setDefaultStartTime,
  setProfileActive,
} from "./support/users";

const PATH = "/tasks/calendar";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
/** A Monday far in the future, so the week is not shared with tasks of other tests. */
const MONDAY = "2031-03-10";
/** The Monday two weeks later, with two tasks that overlap. */
const OVERLAP_DAY = "2031-03-24";
/** A Monday on which the technician of a test has nothing. */
const EMPTY_DAY = "2031-04-07";

type Planning = {
  technician: TestUser & { id: string };
  customer: string;
  customerId: string;
  /** Today, the Monday, the Tuesday, a cancelled task on the Monday and two that overlap. */
  numbers: {
    today: number;
    monday: number;
    tuesday: number;
    cancelled: number;
    overlapping: number[];
  };
};

/** A technician of this test only, with a start time and a few tasks; removed afterwards. */
const test = base.extend<{ planning: Planning }>({
  planning: async ({}, run, testInfo) => {
    const random = Math.random().toString(36).slice(2, 8);
    const user: TestUser = {
      email: `e2e-calendar-${testInfo.project.name}-${Date.now()}-${random}@example.com`,
      fullName: `Karel Kalender ${random}`,
      role: "technician",
    };
    const customer = `E2E kalenderklant ${random}`;
    await ensureUser(user);
    await setDefaultStartTime(user.email, "07:30");
    const customerId = await createCustomer(customer, BACKOFFICE.email, {
      street: "Teststraat 1",
      postalCode: "2440",
      city: "Geel",
    });
    const [today, monday, tuesday, cancelled, ...overlapping] = await createTasksWithStatus(
      user.email,
      BACKOFFICE.email,
      customerId,
      [
        { status: "assigned", scheduledDate: brusselsDay(), city: "Geel" },
        { status: "picked_up", scheduledDate: MONDAY, startTime: "10:00", city: "Geel" },
        { status: "assigned", scheduledDate: "2031-03-11", city: "Mol" },
        { status: "cancelled", scheduledDate: MONDAY, city: "Geel" },
        { status: "assigned", scheduledDate: OVERLAP_DAY, startTime: "10:00", city: "Geel" },
        { status: "assigned", scheduledDate: OVERLAP_DAY, startTime: "10:15", city: "Mol" },
      ],
    );
    const id = await readProfileId(user.email);
    await run({
      technician: { ...user, id },
      customer,
      customerId,
      numbers: {
        today: today!,
        monday: monday!,
        tuesday: tuesday!,
        cancelled: cancelled!,
        overlapping,
      },
    });
    await removeTasksOf(user.email);
    await removeCustomersNamed(customer);
    await removeUser(user.email);
  },
});

async function expectNoViolations(page: Page, where: string): Promise<void> {
  await settle(page);
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(
    results.violations.map((violation) => `${violation.id}: ${violation.help}`),
    where,
  ).toEqual([]);
}

/** The day of the technician: his column on a laptop, his day list on a phone. */
function dayOf(page: Page, planning: Planning, day: string, isMobile: boolean): Locator {
  const { fullName } = planning.technician;
  return page.getByRole("region", { name: isMobile ? `${fullName} · ${day}` : fullName });
}

/** A block or a line of the day list: both have the number of the task in their name. */
const taskLink = (scope: Locator | Page, number: number) =>
  scope.getByRole("link", { name: new RegExp(`#${number}\\b`) });

test.describe("Kalender (B8)", () => {
  test("US-06 AC-5: from the list to the calendar of today and back", async ({
    page,
    planning,
  }) => {
    const { technician, numbers } = planning;
    await signInAs(page, BACKOFFICE, `/tasks?technician=${technician.id}`);
    const views = page.getByRole("navigation", { name: "Weergave" });
    await views.getByRole("link", { name: "Kalender" }).click();

    await expect(page).toHaveURL(`${PATH}?technician=${technician.id}`);
    await expect(taskLink(page, numbers.today)).toBeVisible();

    await views.getByRole("link", { name: "Lijst" }).click();
    await expect(page).toHaveURL("/tasks");
    await expect(page.getByRole("navigation", { name: "Status" })).toBeVisible();
  });

  test("US-15 AC-1, AC-4, AC-6 (BT-K04: with the start time): the day of a technician", async ({
    page,
    planning,
    isMobile,
  }) => {
    const { technician, numbers, customer } = planning;
    await signInAs(page, BACKOFFICE, `${PATH}?date=${MONDAY}&technician=${technician.id}`);
    const day = dayOf(page, planning, "ma 10/03", isMobile);

    await expect(
      day.getByText(isMobile ? "07:30 vertrek depot (startuur)" : "startuur depot 07:30"),
    ).toBeVisible();
    const block = taskLink(day, numbers.monday);
    for (const part of ["10:00", "10:45", "Opgepikt", customer, "Geel", "Nazicht", "ligt vast"]) {
      await expect(block).toHaveAccessibleName(new RegExp(part));
    }
    await expect(block).toContainText("Opgepikt");
    await expect(taskLink(page, numbers.cancelled)).toHaveCount(0);
    await expectNoViolations(page, "day of one technician");

    await block.click();
    await expect(page).toHaveURL(`/tasks/${numbers.monday}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(customer);
  });

  test("US-15 AC-5: week, next period and the filter on technician", async ({
    page,
    planning,
    isMobile,
  }) => {
    const { technician, numbers } = planning;
    await signInAs(page, BACKOFFICE, `${PATH}?date=${MONDAY}`);

    await page.getByRole("combobox", { name: "Technieker" }).selectOption(technician.id);
    await page.getByRole("button", { name: "Filteren" }).click();
    await expect(page).toHaveURL(`${PATH}?date=${MONDAY}&technician=${technician.id}`);

    await page.getByRole("link", { name: "Week", exact: true }).click();
    await expect(page.getByRole("heading", { name: "week 10/03 tot 14/03" })).toBeVisible();
    await expect(taskLink(page, numbers.monday)).toBeVisible();
    await expect(taskLink(page, numbers.tuesday)).toBeVisible();
    await expect(
      page.getByRole("region", {
        name: isMobile ? `${technician.fullName} · vr 14/03` : "vr 14/03",
      }),
    ).toBeVisible();
    await expectNoViolations(page, "week");

    await page.getByRole("link", { name: "Volgende" }).click();
    await expect(page.getByRole("heading", { name: "week 17/03 tot 21/03" })).toBeVisible();
    await expect(taskLink(page, numbers.monday)).toHaveCount(0);
    await page.getByRole("link", { name: "Vorige" }).click();
    await expect(taskLink(page, numbers.monday)).toBeVisible();
  });

  test("US-15 AC-5: a switched-off technician is only there with tasks in the period", async ({
    page,
    planning,
  }) => {
    const { technician } = planning;
    await setProfileActive(technician.email, false);
    await signInAs(page, BACKOFFICE, `${PATH}?date=${MONDAY}`);
    const option = page
      .getByRole("combobox", { name: "Technieker" })
      .locator(`option[value="${technician.id}"]`);
    await expect(option).toHaveText(`${technician.fullName} (uitgeschakeld)`);
    await expectNoViolations(page, "with a switched-off technician");

    await page.goto(`${PATH}?date=2031-03-17`);
    await expect(page.getByRole("heading", { name: "ma 17/03/2031" })).toBeVisible();
    await expect(option).toHaveCount(0);
  });

  test("BT-K04: an overlap is written out and accessible", async ({ page, planning, isMobile }) => {
    const { technician, numbers } = planning;
    await signInAs(page, BACKOFFICE, `${PATH}?date=${OVERLAP_DAY}&technician=${technician.id}`);
    const day = dayOf(page, planning, "ma 24/03", isMobile);
    for (const number of numbers.overlapping) {
      await expect(taskLink(day, number)).toHaveAccessibleName(
        /overlapt: 30 minuten te weinig tijd/,
      );
    }
    await expectNoViolations(page, "overlap");
  });

  test("US-17 AC-1: the open tasks are next to the calendar, under it on a phone", async ({
    page,
    planning,
  }) => {
    const { technician, customer, customerId } = planning;
    const [late, inPeriod, later] = await Promise.all(
      ["2026-01-05", MONDAY, "2031-05-05"].map((day) =>
        createOpenTask(BACKOFFICE.email, customerId, day),
      ),
    );
    await signInAs(page, BACKOFFICE, `${PATH}?date=${MONDAY}&technician=${technician.id}`);
    const list = page.getByRole("complementary", { name: /^Niet ingepland/ });

    const block = taskLink(list, inPeriod!);
    for (const part of [customer, "Gent", "Nazicht", "0u45", "ma 10/03", "09:00"]) {
      await expect(block).toContainText(part);
    }
    await expect(taskLink(list.getByRole("list", { name: "Te laat" }), late!)).toBeVisible();
    await expect(taskLink(page, later!)).toHaveCount(0);
    await expect(
      list.getByRole("link", { name: /^Nog \d+ andere open ta(ak|ken)$/ }),
    ).toHaveAttribute("href", "/tasks?status=open");
    await expectNoViolations(page, "with open tasks");

    await block.click();
    await expect(page).toHaveURL(`/tasks/${inPeriod}`);
  });

  test("BT-K04: a day without tasks says so and is accessible", async ({ page, planning }) => {
    const { technician } = planning;
    await signInAs(page, BACKOFFICE, `${PATH}?date=${EMPTY_DAY}&technician=${technician.id}`);
    await expect(page.getByText(/^Er zijn geen taken op ma 07\/04\/2031\./)).toBeVisible();
    await expectNoViolations(page, "empty day");
  });

  test("the day of all technicians and the buttons of the screen", async ({ page, planning }) => {
    await signInAs(page, BACKOFFICE, `${PATH}?date=${MONDAY}`);
    await expect(page.getByRole("heading", { level: 1, name: "Taken" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "ma 10/03/2031" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Nieuwe taak" })).toBeVisible();
    await expect(page.getByText(planning.technician.fullName).first()).toBeAttached();
    await expectNoViolations(page, "day of all technicians");

    await page.getByRole("link", { name: "Depot en startuur" }).click();
    await expect(page).toHaveURL(`${PATH}/settings`);
    await page.getByRole("link", { name: "← Kalender" }).click();
    await expect(page).toHaveURL(PATH);
  });

  test("BT-K07: another start time for one day, and back to the default", async ({
    page,
    planning,
    isMobile,
  }) => {
    test.skip(isMobile, "the start time of a day is set on the grid, not in the day list");
    const { technician } = planning;
    const address = `${PATH}?date=${MONDAY}&technician=${technician.id}`;
    await signInAs(page, BACKOFFICE, address);
    const column = dayOf(page, planning, "ma 10/03", isMobile);
    const line = column.getByRole("button", { name: /^startuur depot/ });
    const dialog = page.getByRole("dialog", {
      name: `Startuur van ${technician.fullName} op ma 10/03`,
    });
    const field = dialog.getByLabel("Startuur voor deze dag");
    const confirmation = page.getByRole("status").filter({ hasText: technician.fullName });

    await line.click();
    await expect(field).toHaveValue("07:30");
    await expectNoViolations(page, "dialog");
    await field.fill("09:10");
    await field.press("Enter");
    await expect(field).toHaveAccessibleDescription(/Kies een uur per kwartier/);
    await expectNoViolations(page, "dialog with a mistake");

    await field.fill("09:00");
    await field.press("Enter");
    await expect(confirmation).toContainText("is 09:00.");
    await expect(line).toContainText("startuur depot 09:00 (enkel deze dag)");
    await expectNoViolations(page, "with another start time");

    await page.goto(`${PATH}?date=2031-03-11&technician=${technician.id}`);
    await expect(
      dayOf(page, planning, "di 11/03", isMobile).getByRole("button", { name: /^startuur depot/ }),
    ).toContainText("startuur depot 07:30");

    await page.goto(`${PATH}/settings`);
    await expectNoViolations(page, "B9 with a deviation");
    await page.getByRole("link", { name: "ma 10/03: 09:00" }).click();
    await expect(page).toHaveURL(address);

    await line.click();
    await dialog.getByRole("button", { name: "Terug naar standaard" }).click();
    await expect(confirmation).toContainText("standaard startuur, 07:30.");
    await expect(line).not.toContainText("enkel deze dag");
    await expect(line).toContainText("startuur depot 07:30");
  });

  test("a technician does not get the screen", async ({ page }) => {
    await signInAs(page, TECHNICIAN, PATH);
    await expect(page.getByText("Deze pagina is niet voor jou bedoeld")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Weergave" })).toHaveCount(0);
  });
});
