import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

import { CUSTOMER_ACTION_MESSAGES } from "../src/lib/customers/messages";
import { test as base } from "./support/test";
import {
  createInvitedTechnician,
  createWorld,
  loneUser,
  removeWorld,
  type World,
} from "./support/authorization-support";
import { waitForConfirmLinks } from "./support/mailbox";
import { signIn, signInAs } from "./support/sign-in";
import { visible } from "./support/locators";
import { createTasksWithStatus, readProfileId, removeUser } from "./support/users";

/**
 * Accessibility scan of every screen, on the laptop and on the phone (both Playwright projects
 * run this file), with the rules of WCAG 2.1 level A and AA (axe-core tags `wcag2a`, `wcag2aa`,
 * `wcag21a`, `wcag21aa`). Besides the screens themselves it scans the dialogs and the error
 * states, because that is where forms most often go wrong (a message that is not announced, a
 * dialog without a name).
 *
 * A violation fails the test. A violation that was looked at and accepted on purpose goes in
 * `ACCEPTED` below, with the rule, the screens it applies to and the reason; nothing else is
 * ignored. Violations are collected per screen (`expect.soft`), so one run lists all of them.
 *
 * Automatic rules find roughly a third of the accessibility problems. This scan does not replace
 * a check with a screen reader and the keyboard; see the report of this change for what is not
 * covered (zoom to 200 %, reading order, meaningful text).
 */

type Accepted = {
  /** The axe rule id, such as `color-contrast`. */
  rule: string;
  /** The screens (names as passed to `scan`) it applies to. */
  screens: RegExp;
  /** Why this is accepted and not fixed: who decided, and what is the plan. */
  reason: string;
};

/** Empty on purpose: add an entry only after a violation was judged and accepted. */
const ACCEPTED: Accepted[] = [];

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

type Fixtures = { world: World };

const test = base.extend<Fixtures>({
  world: async ({}, run, testInfo) => {
    const world = await createWorld(testInfo.project.name, "a11y");
    try {
      await run(world);
    } finally {
      await removeWorld(world);
    }
  },
});

/** Waits until nothing is moving any more (dialogs zoom in), so colours are measured at rest. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const finished = Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    );
    // An animation that never ends must fail the test with a message, not hang until the timeout.
    const giveUp = new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error("settle: the animations did not finish within 10 s")),
        10_000,
      ),
    );
    await Promise.race([finished, giveUp]);
  });
}

/** Scans the page as it is now and records every violation that is not accepted. */
async function scan(page: Page, screen: string): Promise<void> {
  // Colours are judged at rest. A submit button fades in when React takes its form over, which can
  // happen right after `settle`; without transitions it has its final colour at once (#317).
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
  await settle(page);
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const unexpected = results.violations.filter(
    (violation) =>
      !ACCEPTED.some((entry) => entry.rule === violation.id && entry.screens.test(screen)),
  );
  expect
    .soft(
      unexpected.map(
        (violation) =>
          `${violation.id} (${violation.impact}): ${violation.help}\n    ` +
          violation.nodes
            .slice(0, 5)
            .map((node) => node.target.join(" "))
            .join("\n    "),
      ),
      `${screen}: WCAG 2.1 AA violations`,
    )
    .toEqual([]);
}

const heading = (page: Page, name: string | RegExp) =>
  visible(page.getByRole("heading", { level: 1, name }));

/** Opens an address and scans it once its heading is there (not the loading skeleton). */
async function scanPage(page: Page, address: string, name: string | RegExp, screen: string) {
  await page.goto(address);
  await expect(heading(page, name)).toBeVisible();
  await scan(page, screen);
}

/** Clicks until the dialog is open: a click does nothing before the page is hydrated. */
async function openDialog(page: Page, trigger: Locator, timeout?: number): Promise<Locator> {
  const dialog = page.getByRole("dialog");
  await expect(async () => {
    if (!(await dialog.isVisible())) {
      await trigger.click({ timeout: 5_000 });
    }
    await expect(dialog).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout });
  return dialog;
}

async function closeDialog(page: Page, dialog: Locator): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
}

// ---------------------------------------------------------------------------------------------

test.describe("not signed in (G1, G2, G3 and the confirm page)", () => {
  test("login: the form and its error states", async ({ page }) => {
    await scanPage(page, "/login", "Aanmelden bij de planning", "G1 login");
    await page.locator('form[data-hydrated="true"]:visible').waitFor();

    await page.getByRole("button", { name: "Aanmelden" }).click();
    await expect(visible(page.getByText("Vul de 2 gemarkeerde velden in."))).toBeVisible();
    await scan(page, "G1 login, empty fields");

    await signIn(page, { email: "bestaat-niet@example.com" });
    await expect(page.locator("form").getByRole("status")).toBeVisible();
    await scan(page, "G1 login, wrong credentials");

    await scanPage(
      page,
      "/login?reason=disabled",
      "Aanmelden bij de planning",
      "G1 login, account switched off",
    );
    await expect(
      visible(page.getByText("Je account is uitgeschakeld. Neem contact op met kantoor.")),
    ).toBeVisible();
  });

  test("forgot password: the form, the field error and the answer", async ({ page }) => {
    await scanPage(page, "/forgot-password", "Wachtwoord vergeten", "G3 forgot password");
    await page.locator('form[data-hydrated="true"]:visible').waitFor();

    await page.getByLabel("E-mailadres").fill("geen-mailadres");
    await page.getByRole("button", { name: "Stuur mij een link" }).click();
    await expect(visible(page.getByText("Vul een geldig e-mailadres in.")).first()).toBeVisible();
    await scan(page, "G3 forgot password, invalid address");

    // An address nobody has: the answer is the same, and no mail is sent.
    await page.getByLabel("E-mailadres").fill("niemand-a11y@example.com");
    await page.getByRole("button", { name: "Stuur mij een link" }).click();
    await expect(visible(page.getByText(/Als dit e-mailadres bij ons gekend is/))).toBeVisible();
    await scan(page, "G3 forgot password, answer");
  });

  test("set password without a valid link, and the confirm page", async ({ page }) => {
    await scanPage(
      page,
      "/set-password?mode=invite&error=link",
      "Wachtwoord instellen",
      "G2 invalid invitation link",
    );
    await scanPage(
      page,
      "/set-password?mode=reset&error=link",
      "Wachtwoord instellen",
      "G2 invalid reset link",
    );
    await scanPage(
      page,
      "/set-password?mode=reset&error=expired",
      "Wachtwoord instellen",
      "G2 expired reset link",
    );
    await scanPage(
      page,
      "/auth/confirm?token_hash=a11y-test&type=invite",
      "Welkom bij de planning",
      "confirm, invitation",
    );
    await scanPage(
      page,
      "/auth/confirm?token_hash=a11y-test&type=recovery",
      "Nieuw wachtwoord kiezen",
      "confirm, reset",
    );
  });
});

test.describe("invited, choosing a password (G2)", () => {
  test("the form and its error state", async ({ page }, testInfo) => {
    const user = loneUser(testInfo.project.name, "a11y-invited", "Ine Uitgenodigd");
    try {
      await createInvitedTechnician(user.email, user.fullName);
      const [link] = await waitForConfirmLinks(user.email);
      await page.goto(link);
      await page.getByRole("button", { name: "Wachtwoord instellen" }).click();
      await expect(page).toHaveURL(/\/set-password\?mode=invite$/);
      await expect(heading(page, /^Welkom, /)).toBeVisible();
      await page.locator('form[data-hydrated="true"]:visible').waitFor();
      await scan(page, "G2 choose a password");

      await page.getByLabel("Nieuw wachtwoord", { exact: true }).fill("n".repeat(11));
      await page.getByLabel("Herhaal wachtwoord").fill("anders");
      await page.getByRole("button", { name: "Wachtwoord bewaren" }).click();
      await expect(
        visible(page.getByText("Je wachtwoord moet minstens 12 tekens hebben.")).first(),
      ).toBeVisible();
      await scan(page, "G2 choose a password, error");
    } finally {
      await removeUser(user.email);
    }
  });
});

test.describe("invoicing (route group)", () => {
  test("the screens for the back office, and G4 for a technician", async ({ page, world }) => {
    await signInAs(page, world.office);
    await scanPage(page, "/invoicing", "Te factureren", "F2 to invoice");
    await scanPage(page, "/invoicing/proposals", "Voorstellen", "F3 proposals");
    await scanPage(page, "/invoicing/exports", "Exportbestanden", "F5 export files");
    await scanPage(page, "/invoicing/prices", "Prijzen", "F1 prices");

    await page.context().clearCookies();
    await signInAs(page, world.technician);
    await scanPage(page, "/invoicing", "Deze pagina bestaat (nog) niet", "G4 not found");
  });
});

test.describe("technician (T1, T2, T3)", () => {
  test("my tasks, a task, the pick-up dialog and the completion form", async ({ page, world }) => {
    await signInAs(page, world.technician);
    const { tasks } = world;

    await scanPage(page, "/my-tasks", "Mijn taken", "T1 my tasks");
    await scanPage(page, "/my-tasks?tab=done", "Mijn taken", "T1 my tasks, done");

    await scanPage(page, `/my-tasks/${tasks.assigned}`, /Bakkerij/, "T2 task, assigned");
    const dialog = await openDialog(
      page,
      visible(page.getByRole("button", { name: "Oppikken", exact: true })),
    );
    await expect(dialog).toContainText("Taak oppikken?");
    await scan(page, "T2 pick-up dialog");
    await closeDialog(page, dialog);

    await scanPage(page, `/my-tasks/${tasks.pickedUp}`, /Bakkerij/, "T2 task, picked up");
    await scanPage(page, `/my-tasks/${tasks.completed}`, /Bakkerij/, "T2 task, completed");

    await scanPage(
      page,
      `/my-tasks/${tasks.pickedUp}/complete`,
      "Taak afmelden",
      "T3 completion form",
    );
    const message = visible(
      page.getByText("Vul de gewerkte uren in. Dat moet minstens 0u15 zijn."),
    );
    await expect(async () => {
      await visible(page.getByRole("button", { name: /^Taak afmelden/ })).click();
      await expect(message.first()).toBeVisible({ timeout: 2_000 });
    }).toPass();
    await scan(page, "T3 completion form, error");

    const [cancelled] = await createTasksWithStatus(
      world.technician.email,
      world.office.email,
      world.customerId,
      [{ status: "cancelled", scheduledDate: "2031-03-20", cancellationReason: "Klant zegde af" }],
    );
    await scanPage(page, `/my-tasks/${cancelled}`, /geannuleerd/, "T2 task, cancelled");
    await scanPage(
      page,
      "/my-tasks/99999999",
      "Deze taak bestaat niet of is niet aan jou toegewezen.",
      "T2 task not found",
    );

    await scanPage(
      page,
      "/tasks",
      "Deze pagina is niet voor jou bedoeld",
      "not for you (technician)",
    );
    await scanPage(page, "/bestaat-niet", "Deze pagina bestaat (nog) niet", "404 page");
  });

  test("my tasks without any task", async ({ page, world }) => {
    await signInAs(page, world.spare);
    await scanPage(page, "/my-tasks", "Mijn taken", "T1 my tasks, empty");
    await expect(visible(page.getByText(/Je hebt geen taken/))).toBeVisible();
    await scanPage(page, "/my-tasks?tab=done", "Mijn taken", "T1 my tasks, done, empty");
  });
});

test.describe("backoffice (B1 to B7)", () => {
  test("the task overview, the invoicing selection and its dialog, and the empty filter", async ({
    page,
    world,
  }) => {
    await signInAs(page, world.office);
    await scanPage(page, "/tasks", "Taken", "B1 overview");

    const technicianId = await readProfileId(world.technician.email);
    await scanPage(
      page,
      `/tasks?status=completed&technician=${technicianId}`,
      "Taken",
      "B1 overview, completed",
    );
    const box = visible(
      page.getByRole("checkbox", {
        name: new RegExp(`^Selecteer taak #${world.tasks.completed},`),
      }),
    );
    await expect(box).toBeVisible();
    await expect(async () => {
      await box.click();
      await expect(visible(page.getByText("1 taak geselecteerd"))).toBeVisible({ timeout: 2_000 });
    }).toPass();
    await scan(page, "B1 overview, task selected");
    const dialog = await openDialog(
      page,
      visible(page.getByRole("button", { name: "Markeer als gefactureerd" })),
    );
    await scan(page, "B1 invoicing dialog");
    await closeDialog(page, dialog);

    const spareId = await readProfileId(world.spare.email);
    await scanPage(page, `/tasks?technician=${spareId}`, "Taken", "B1 overview, empty filter");
    await expect(visible(page.getByText("Geen taken gevonden voor deze filter."))).toBeVisible();
  });

  test.describe("a task in every status, with its dialogs", () => {
    // Each test signs in and scans several screens with axe: slow on a busy runner.
    test.beforeEach(() => {
      test.setTimeout(90_000);
    });

    test("Toegewezen: the cancel dialog and its error", async ({ page, world }) => {
      let dialog: Locator;
      await test.step("sign in and open the task", async () => {
        await signInAs(page, world.office);
        await scanPage(page, `/tasks/${world.tasks.assigned}`, /Bakkerij/, "B3 task, assigned");
      });
      await test.step("open the cancel dialog and scan it", async () => {
        dialog = await openDialog(
          page,
          visible(page.getByRole("button", { name: "Taak annuleren", exact: true })),
          15_000,
        );
        await scan(page, "B3 cancel dialog");
      });
      await test.step("a reason that is too long gives the message inside the dialog", async () => {
        // The field has `maxlength`, which `fill` obeys, so it is taken off first: the server
        // must answer for a form that was not made by this page as well.
        const reason = dialog.getByLabel(/Reden/);
        await reason.evaluate((field) => field.removeAttribute("maxlength"));
        await reason.fill("x".repeat(501), { timeout: 10_000 });
        await dialog.getByRole("button", { name: "Taak annuleren" }).click({ timeout: 10_000 });
        await expect(
          dialog.getByText(/De reden is te lang\./),
          "the message 'De reden is te lang.' in the cancel dialog",
        ).toBeVisible({ timeout: 10_000 });
        await scan(page, "B3 cancel dialog, error");
      });
      await test.step("close the dialog", async () => {
        await page.keyboard.press("Escape");
        await expect(dialog, "the cancel dialog closes on Escape").toBeHidden({ timeout: 10_000 });
      });
    });

    test("Toegewezen: the edit form", async ({ page, world }) => {
      await test.step("sign in", async () => {
        await signInAs(page, world.office);
      });
      await test.step("open the edit form and scan it", async () => {
        await scanPage(page, `/tasks/${world.tasks.assigned}/edit`, /bewerken$/, "B2 edit task");
      });
    });

    test("Opgepikt: the reset dialog", async ({ page, world }) => {
      await signInAs(page, world.office);
      await scanPage(page, `/tasks/${world.tasks.pickedUp}`, /Bakkerij/, "B3 task, picked up");
      const dialog = await openDialog(
        page,
        visible(page.getByRole("button", { name: "Terugzetten" })),
      );
      await scan(page, "B3 reset dialog");
      await closeDialog(page, dialog);
    });

    test("Afgewerkt: the correct-hours dialog and its error, and the invoicing dialog", async ({
      page,
      world,
    }) => {
      await signInAs(page, world.office);
      await scanPage(page, `/tasks/${world.tasks.completed}`, /Bakkerij/, "B3 task, completed");
      let dialog = await openDialog(
        page,
        visible(page.getByRole("button", { name: "Uren corrigeren" })),
      );
      await scan(page, "B3 correct hours dialog");
      // New hours without a reason: the message sits inside the dialog.
      await dialog.getByLabel(/Nieuwe uren/).selectOption("60");
      await dialog.getByRole("button", { name: "Correctie bewaren" }).click();
      await expect(
        dialog.getByText("Geef een reden voor de correctie", { exact: false }),
      ).toBeVisible();
      await scan(page, "B3 correct hours dialog, error");
      await closeDialog(page, dialog);

      dialog = await openDialog(
        page,
        visible(page.getByRole("button", { name: "Markeer als gefactureerd" })),
      );
      await scan(page, "B3 invoicing dialog");
      await closeDialog(page, dialog);
    });

    test("Gefactureerd: the dialog that takes the mark off", async ({ page, world }) => {
      await signInAs(page, world.office);
      await scanPage(page, `/tasks/${world.tasks.invoiced}`, /Bakkerij/, "B3 task, invoiced");
      const dialog = await openDialog(
        page,
        visible(page.getByRole("button", { name: "Markering ongedaan maken" })),
      );
      await scan(page, "B3 unmark invoicing dialog");
      await closeDialog(page, dialog);
    });

    test("Geannuleerd and a task that does not exist", async ({ page, world }) => {
      await signInAs(page, world.office);
      const [cancelled] = await createTasksWithStatus(
        world.technician.email,
        world.office.email,
        world.customerId,
        [
          {
            status: "cancelled",
            scheduledDate: "2031-03-20",
            cancellationReason: "Klant zegde af",
          },
        ],
      );
      await scanPage(page, `/tasks/${cancelled}`, /Bakkerij/, "B3 task, cancelled");
      await scanPage(
        page,
        "/tasks/99999999",
        "Deze taak bestaat niet (meer).",
        "B3 task not found",
      );
    });
  });

  test("new task, export and their error states", async ({ page, world }) => {
    await signInAs(page, world.office);

    await scanPage(page, "/tasks/new", "Nieuwe taak", "B2 new task");
    await expect(async () => {
      await page.getByRole("button", { name: "Taak bewaren" }).click();
      await expect(visible(page.getByText(/gemarkeerde velde?n? in\./)).first()).toBeVisible({
        timeout: 2_000,
      });
    }).toPass();
    // The summary has the focus and no `role="alert"`: it is read once.
    await expect(page.locator('form [data-slot="alert"]')).toBeFocused();
    await expect(page.locator('form [data-slot="alert"]')).not.toHaveAttribute("role");
    await scan(page, "B2 new task, errors");

    await scanPage(page, "/tasks/export", "Exporteren voor de facturatie", "B4 export");
    await scanPage(
      page,
      "/tasks/export?problem=missing",
      "Exporteren voor de facturatie",
      "B4 export, problem",
    );
  });

  test("customers and technicians, with their dialogs", async ({ page, world }) => {
    await signInAs(page, world.office);

    await scanPage(page, "/customers", "Klanten", "B5 customers");
    await scanPage(
      page,
      "/customers?q=geen-klant-met-deze-naam",
      "Klanten",
      "B5 customers, no result",
    );
    await scanPage(page, `/customers/${world.customerId}`, /Bakkerij/, "B6 customer");
    await scanPage(
      page,
      "/customers/00000000-0000-4000-8000-000000000000",
      "Deze klant bestaat niet (meer).",
      "B6 customer not found",
    );
    await scanPage(page, "/customers/new", "Nieuwe klant", "B6 new customer");
    // A customer has one required field (the name): the summary of the application, for one field.
    const summary = CUSTOMER_ACTION_MESSAGES.notSaved(1);
    await expect(async () => {
      await page.getByRole("button", { name: "Klant bewaren" }).click();
      await expect(visible(page.getByText(summary)).first()).toBeVisible({ timeout: 2_000 });
    }).toPass();
    await expect(page.locator('form [data-slot="alert"]')).toBeFocused();
    await expect(page.locator('form [data-slot="alert"]')).not.toHaveAttribute("role");
    await scan(page, "B6 new customer, errors");

    await scanPage(page, "/technicians", "Techniekers", "B7 technicians");
    const rowOf = (email: string) => visible(page.getByRole("row", { name: new RegExp(email) }));

    let dialog = await openDialog(
      page,
      visible(page.getByRole("button", { name: "Technieker toevoegen" })),
    );
    await scan(page, "B7 add technician dialog");
    await dialog.locator('form[data-hydrated="true"]:visible').waitFor();
    await dialog.getByRole("button", { name: "Uitnodiging versturen" }).click();
    await expect(dialog.getByText("Vul de naam in.").first()).toBeVisible();
    await scan(page, "B7 add technician dialog, errors");
    await closeDialog(page, dialog);

    dialog = await openDialog(
      page,
      rowOf(world.spare.email).getByRole("button", { name: /^Uitschakelen/ }),
    );
    await scan(page, "B7 switch off dialog");
    await closeDialog(page, dialog);

    dialog = await openDialog(
      page,
      rowOf(world.dormant.email).getByRole("button", { name: /^Opnieuw activeren/ }),
    );
    await scan(page, "B7 reactivate dialog");
    await closeDialog(page, dialog);

    dialog = await openDialog(
      page,
      rowOf(world.pending.email).getByRole("button", { name: /^Uitnodiging intrekken/ }),
    );
    await scan(page, "B7 revoke invitation dialog");
    await closeDialog(page, dialog);

    await scanPage(
      page,
      "/my-tasks",
      "Deze pagina is niet voor jou bedoeld",
      "not for you (backoffice)",
    );
  });
});

test("the offline shell has no violations", async ({ page }) => {
  await page.goto("/offline");
  // Without a sign-in nothing is saved on this device; the screens with tasks are scanned in
  // `offline-screens.spec.ts`.
  await expect(
    page.getByRole("heading", { name: "Er staan nog geen taken op deze gsm." }),
  ).toBeVisible();
  await scan(page, "offline shell");
});
