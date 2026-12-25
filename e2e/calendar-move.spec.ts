import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

import { settle } from "./support/settle";
import { signInAs } from "./support/sign-in";
import { test as base } from "./support/test";
import { BACKOFFICE, type TestUser } from "./support/test-users";
import {
  changeTaskInstructions,
  createCustomer,
  createOpenTask,
  createTasksWithStatus,
  ensureUser,
  readAuditEventsSince,
  readDatabaseNow,
  readProfileId,
  readTaskByNumber,
  removeCustomersNamed,
  removeTasksOf,
  removeUser,
  setDefaultStartTime,
  setProfileActive,
} from "./support/users";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
/** A Monday and Tuesday far in the future, so the days are not shared with other specs. */
const MONDAY = "2031-06-02";
const TUESDAY = "2031-06-03";
/** One hour on the grid, in pixels. */
const HOUR = 96;

type Technician = TestUser & { id: string };
type Board = {
  /** Their names sort next to each other, so their columns are neighbours. */
  first: Technician;
  second: Technician;
  customerId: string;
  /** Of the first technician on Monday: at 10:00 (assigned) and at 12:00 (picked up). */
  assigned: number;
  pickedUp: number;
};

const test = base.extend<{ board: Board }>({
  board: async ({}, run, testInfo) => {
    const random = Math.random().toString(36).slice(2, 8);
    const technician = async (suffix: "A" | "B"): Promise<Technician> => {
      const user: TestUser = {
        email: `e2e-move-${suffix.toLowerCase()}-${testInfo.project.name}-${Date.now()}-${random}@example.com`,
        fullName: `Sleep ${random} ${suffix}`,
        role: "technician",
      };
      await ensureUser(user);
      await setDefaultStartTime(user.email, "07:30");
      return { ...user, id: await readProfileId(user.email) };
    };
    const first = await technician("A");
    const second = await technician("B");
    const customer = `E2E sleepklant ${random}`;
    const customerId = await createCustomer(customer, BACKOFFICE.email, {
      street: "Teststraat 1",
      postalCode: "2440",
      city: "Geel",
    });
    const [assigned, pickedUp] = await createTasksWithStatus(
      first.email,
      BACKOFFICE.email,
      customerId,
      [
        { status: "assigned", scheduledDate: MONDAY, startTime: "10:00" },
        { status: "picked_up", scheduledDate: MONDAY, startTime: "12:00" },
      ],
    );
    await run({ first, second, customerId, assigned: assigned!, pickedUp: pickedUp! });
    for (const user of [first, second]) {
      await removeTasksOf(user.email);
    }
    await removeCustomersNamed(customer);
    for (const user of [first, second]) {
      await removeUser(user.email);
    }
  },
});

// Tall enough for the morning of the grid without scrolling while dragging.
test.use({ viewport: { width: 1280, height: 1200 } });
test.skip(({ isMobile }) => isMobile, "there is no dragging on a phone (design B8)");

async function expectNoViolations(page: Page, where: string): Promise<void> {
  await settle(page);
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(
    results.violations.map((violation) => `${violation.id}: ${violation.help}`),
    where,
  ).toEqual([]);
}

const column = (page: Page, name: string): Locator => page.getByRole("region", { name });

const block = (scope: Locator | Page, number: number): Locator =>
  scope.getByRole("link", { name: new RegExp(`#${number}\\b`) });

/** The confirmation or refusal of a move. */
const notice = (page: Page, role: "status" | "alert", number: number): Locator =>
  // Not the live region of the dragging, which only says "opgenomen" and "neergezet".
  page
    .getByRole(role)
    .filter({ hasText: `#${number} ` })
    .filter({ hasNotText: /opgenomen|neergezet|afgebroken/ });

/** The browser has to have taken over the page before a block can be dragged. */
async function openCalendar(page: Page, path: string, number: number): Promise<void> {
  await signInAs(page, BACKOFFICE, path);
  await ready(block(page, number));
}

async function ready(link: Locator): Promise<void> {
  await expect(link).toHaveAttribute("aria-describedby", "calendar-instructions");
}

/** Drags with the mouse: `dx` to the side and `dy` down, both in pixels. */
async function drag(page: Page, source: Locator, dx: number, dy: number): Promise<void> {
  await source.scrollIntoViewIfNeeded();
  const box = (await source.boundingBox())!;
  const x = box.x + 30;
  const y = box.y + 8;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 12 });
  await page.mouse.up();
}

/** How far to the side the other column is. */
async function between(from: Locator, to: Locator): Promise<number> {
  await to.scrollIntoViewIfNeeded();
  return (await to.boundingBox())!.x - (await from.boundingBox())!.x;
}

const day = (technician: Technician) =>
  `/tasks/calendar?date=${MONDAY}&technician=${technician.id}`;

test.describe("Slepen op de kalender (B8)", () => {
  test("US-19 AC-2, AC-5, US-21 AC-1: another hour with the mouse, and undo", async ({
    page,
    board,
  }) => {
    const { first, assigned } = board;
    const since = await readDatabaseNow();
    await openCalendar(page, day(first), assigned);
    const task = block(page, assigned);

    // A few pixels more than two hours: it lands on the quarter.
    await drag(page, task, 0, 2 * HOUR + 5);
    await expect(notice(page, "status", assigned)).toContainText(
      `verplaatst naar ma 02/06 om 12:00 bij ${first.fullName}`,
    );
    await expect(task).toHaveAccessibleName(/12:00/);
    await expect(page).toHaveURL(day(first));
    await expectNoViolations(page, "after a move");
    expect((await readTaskByNumber(assigned))!.startTime).toBe("12:00:00");

    const events = (await readAuditEventsSince(since)).filter(
      (event) => event.action === "task_moved" && event.details?.source === "calendar",
    );
    expect(events.map((event) => event.details)).toContainEqual(
      expect.objectContaining({ changed_fields: ["start_time"] }),
    );

    await page.getByRole("button", { name: "Ongedaan maken" }).click();
    await expect(task).toHaveAccessibleName(/10:00/);
    expect((await readTaskByNumber(assigned))!.startTime).toBe("10:00:00");
  });

  test("US-19 AC-2: another day in the week view", async ({ page, board }) => {
    const { first, assigned } = board;
    await openCalendar(page, `${day(first)}&view=week`, assigned);
    const monday = column(page, "ma 02/06");
    const tuesday = column(page, "di 03/06");

    await drag(page, block(page, assigned), await between(monday, tuesday), 0);

    await expect(block(tuesday, assigned)).toHaveAccessibleName(/10:00/);
    expect((await readTaskByNumber(assigned))!.scheduledDate).toBe(TUESDAY);
  });

  test("US-20 AC-1, US-19 AC-7: to another technician, who sees it in Mijn taken", async ({
    page,
    board,
    newContext,
  }) => {
    const { first, second, assigned } = board;
    await openCalendar(page, `/tasks/calendar?date=${MONDAY}`, assigned);
    const from = column(page, first.fullName);
    const to = column(page, second.fullName);

    await drag(page, block(from, assigned), await between(from, to), HOUR);

    await expect(block(to, assigned)).toHaveAccessibleName(/11:00/);
    await expect(block(from, assigned)).toHaveCount(0);

    for (const [technician, count] of [
      [first, 0],
      [second, 1],
    ] as const) {
      const context = await newContext();
      const phone = await context.newPage();
      await signInAs(phone, technician, "/my-tasks?tab=upcoming");
      await expect(phone.getByRole("heading", { level: 1, name: "Mijn taken" })).toBeVisible();
      const card = phone.getByRole("link", { name: new RegExp(`#${assigned}\\b`) });
      await expect(card).toHaveCount(count);
      if (count === 1) {
        await expect(card).toContainText("11:00");
      }
      await context.close();
    }
  });

  test("US-19 AC-2, US-20 AC-1: with the keyboard", async ({ page, board }) => {
    const { first, second, assigned } = board;
    await openCalendar(page, `/tasks/calendar?date=${MONDAY}`, assigned);
    const from = column(page, first.fullName);
    const to = column(page, second.fullName);
    const task = block(from, assigned);
    const spoken = page.getByRole("status").filter({ hasText: /opgenomen|neergezet|\d\d:\d\d, / });

    await task.focus();
    await page.keyboard.press("Space");
    await expect(spoken).toContainText(`opgenomen. 10:00, ${first.fullName}`);
    await page.keyboard.press("ArrowDown");
    await expect(spoken).toContainText(`10:15, ${first.fullName}`);
    await page.keyboard.press("ArrowDown");
    await expect(spoken).toContainText("10:30, ");
    await page.keyboard.press("ArrowRight");
    await expect(spoken).toContainText(`10:30, ${second.fullName}`);
    await expectNoViolations(page, "while dragging");
    await page.keyboard.press("Space");

    await expect(block(to, assigned)).toHaveAccessibleName(/10:30/);
    await expect(block(to, assigned)).toBeFocused();
    expect((await readTaskByNumber(assigned))!.assigneeEmail).toBe(second.email);
  });

  test("Escape puts the block back", async ({ page, board }) => {
    const { first, assigned } = board;
    await openCalendar(page, day(first), assigned);
    const task = block(page, assigned);

    await task.focus();
    await page.keyboard.press("Space");
    await expect(page.getByRole("status").filter({ hasText: "opgenomen" })).toBeAttached();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("status").filter({ hasText: "10:15, " })).toBeAttached();
    await page.keyboard.press("Escape");

    await expect(page.getByRole("status").filter({ hasText: "afgebroken" })).toBeAttached();
    await expect(task).toHaveAccessibleName(/10:00/);
    expect((await readTaskByNumber(assigned))!.startTime).toBe("10:00:00");
  });

  test("US-17 AC-2: an open task from the list onto a technician", async ({ page, board }) => {
    const { second, customerId, assigned } = board;
    const open = await createOpenTask(BACKOFFICE.email, customerId, MONDAY);
    await openCalendar(page, day(second), open);
    const list = page.getByRole("complementary", { name: /^Niet ingepland/ });
    const task = block(list, open);
    const target = column(page, second.fullName);

    await task.scrollIntoViewIfNeeded();
    const from = (await task.boundingBox())!;
    const to = (await target.boundingBox())!;
    // The top of the card at 08:00: the column head is 96 pixels, 07:00 is 24 below it.
    const top = to.y + 96 + 24 + HOUR;
    await drag(page, task, to.x - from.x, top - from.y);

    await expect(notice(page, "status", open)).toContainText(
      `toegewezen aan ${second.fullName}, ma 02/06 om 08:00`,
    );
    await expect(block(target, open)).toHaveAccessibleName(/Toegewezen/);
    await expect(block(list, open)).toHaveCount(0);
    expect((await readTaskByNumber(open))!.status).toBe("assigned");

    await page.getByRole("button", { name: "Ongedaan maken" }).click();
    await expect(block(list, open)).toContainText("09:00");
    expect((await readTaskByNumber(open))!.status).toBe("open");
    expect(assigned).toBeGreaterThan(0);
  });

  test("US-04 AC-4, US-19 AC-3: a picked up task stays where it is", async ({ page, board }) => {
    const { first, assigned, pickedUp } = board;
    await openCalendar(page, day(first), assigned);
    const task = block(page, pickedUp);

    await drag(page, task, 0, HOUR);

    const refusal = notice(page, "alert", pickedUp);
    await expect(refusal).toContainText(`opgepikt door ${first.fullName} en ligt vast`);
    await expect(page).toHaveURL(day(first));
    await expect(task).toHaveAccessibleName(/12:00/);
    await expectNoViolations(page, "refusal of a picked up task");
    expect((await readTaskByNumber(pickedUp))!.startTime).toBe("12:00:00");

    await page.getByRole("button", { name: "Melding sluiten" }).click();
    await expect(refusal).toHaveCount(0);
    await task.focus();
    await page.keyboard.press("Space");
    await expect(refusal).toBeVisible();
    await page.getByRole("link", { name: "Naar de taak" }).click();
    await expect(page).toHaveURL(`/tasks/${pickedUp}`);
  });

  test("US-20 AC-2: not to a switched-off technician", async ({ page, board }) => {
    const { first, second, customerId, assigned } = board;
    // A column of a switched-off technician is only there with a task on that day.
    await createTasksWithStatus(second.email, BACKOFFICE.email, customerId, [
      { status: "assigned", scheduledDate: MONDAY, startTime: "15:00" },
    ]);
    await setProfileActive(second.email, false);
    await openCalendar(page, `/tasks/calendar?date=${MONDAY}`, assigned);
    const from = column(page, first.fullName);
    const to = column(page, `${second.fullName} (uitgeschakeld)`);

    await drag(page, block(from, assigned), await between(from, to), 0);

    await expect(page.getByRole("alert").filter({ hasText: second.fullName })).toContainText(
      "is niet meer actief. Kies een andere technieker.",
    );
    await expect(block(from, assigned)).toBeVisible();
    expect((await readTaskByNumber(assigned))!.assigneeEmail).toBe(first.email);
  });

  test("US-19 AC-4: a task that a colleague changed meanwhile", async ({ page, board }) => {
    const { first, assigned } = board;
    await openCalendar(page, day(first), assigned);
    await changeTaskInstructions(assigned, "Intussen gewijzigd");

    await drag(page, block(page, assigned), 0, HOUR);

    const refusal = page.getByRole("alert").filter({ hasText: "Deze taak is intussen gewijzigd." });
    await expect(refusal).toBeVisible();
    expect((await readTaskByNumber(assigned))!.startTime).toBe("10:00:00");

    // The message goes away when the reloaded calendar is there.
    await page.getByRole("button", { name: "Kalender herladen" }).click();
    await expect(refusal).toHaveCount(0);
    await drag(page, block(page, assigned), 0, HOUR);
    await expect(block(page, assigned)).toHaveAccessibleName(/11:00/);
  });

  test("US-19 AC-6: without dragging, through the form of the task", async ({ page, board }) => {
    const { first, assigned } = board;
    await openCalendar(page, day(first), assigned);

    await block(page, assigned).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/tasks/${assigned}`);
    await page.getByRole("link", { name: "Bewerken" }).click();
    await page.getByLabel(/^Startuur/).fill("14:00");
    await page.getByRole("button", { name: /bewaren/i }).click();
    await expect(page).toHaveURL(new RegExp(`/tasks/${assigned}(\\?|$)`));

    await page.goto(day(first));
    await expect(block(page, assigned)).toHaveAccessibleName(/14:00/);
  });
});
