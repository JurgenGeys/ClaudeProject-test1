import { expect, type Page } from "@playwright/test";

import { test as base } from "./support/test";
import { downloadFrom } from "./support/download";
import { signIn } from "./support/sign-in";
import { BACKOFFICE, TEST_PASSWORD, type TestUser } from "./support/test-users";
import {
  createCustomer,
  createTasksWithStatus,
  ensureUser,
  readAuditEventsSince,
  readDatabaseNow,
  readProfileId,
  removeCustomersNamed,
  removeTasksOf,
  removeUser,
  setTaskCompletedAt,
  type AuditRow,
} from "./support/users";

// The audit log (ADR-0007, issue #110) as the application really writes it: backoffice does things
// through the screens, and the rows are read from the database. The log cannot be emptied (a
// trigger refuses), so these tests only look at rows since their own start, found by actor and
// object because desktop and mobile run side by side.

const test = base.extend<{
  technician: TestUser;
  token: string;
  since: Date;
  inviteeEmail: string;
}>({
  technician: async ({}, run, testInfo) => {
    const random = Math.random().toString(36).slice(2, 8);
    const user: TestUser = {
      email: `e2e-audit-${testInfo.project.name}-${Date.now()}-${random}@example.com`,
      fullName: `Bram Audit ${random}`,
      role: "technician",
    };
    await ensureUser(user);
    await run(user);
    await removeTasksOf(user.email);
    await removeUser(user.email);
  },
  token: async ({}, run, testInfo) => {
    const token = `Zqxaud${testInfo.project.name}${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
    await run(token);
    await removeCustomersNamed(token);
  },
  inviteeEmail: async ({}, run, testInfo) => {
    const email = `e2e-audit-invitee-${testInfo.project.name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
    await run(email);
    await removeUser(email);
  },
  since: async ({}, run) => {
    await run(await readDatabaseNow());
  },
});

async function signInAsBackoffice(page: Page): Promise<void> {
  await signIn(page, BACKOFFICE);
  await expect(page).toHaveURL("/tasks");
}

/** Waits until a row that matches shows up (the page is faster than the database read). */
async function findEvent(
  since: Date,
  matches: (row: AuditRow) => boolean,
  what: string,
): Promise<AuditRow> {
  let found: AuditRow | undefined;
  await expect
    .poll(
      async () => {
        found = (await readAuditEventsSince(since)).find(matches);
        return found !== undefined;
      },
      { message: `an audit event: ${what}`, timeout: 10_000 },
    )
    .toBe(true);
  return found!;
}

/** Every text in a row: the columns and every key and value of `details`. */
function textsOf(row: AuditRow): string[] {
  const texts: string[] = [];
  const walk = (value: unknown) => {
    if (typeof value === "string") {
      texts.push(value);
    } else if (Array.isArray(value)) {
      value.forEach(walk);
    } else if (value && typeof value === "object") {
      for (const [key, inner] of Object.entries(value)) {
        texts.push(key);
        walk(inner);
      }
    }
  };
  walk(row.details);
  texts.push(
    row.action,
    row.outcome,
    row.object_type ?? "",
    row.actor_id ?? "",
    row.object_id ?? "",
  );
  return texts;
}

/**
 * Privacy (ADR-0007): in no row since the start, and in no column, an e-mail address, an IP
 * address, a password, or the address of a test user. The rows of other tests count too: none of
 * them may hold such a thing either.
 */
async function expectNoPersonalData(since: Date, secrets: string[]): Promise<void> {
  const rows = await readAuditEventsSince(since);
  expect(rows.length).toBeGreaterThan(0);
  const IPV4 = /\b\d{1,3}(\.\d{1,3}){3}\b/;
  const IPV6 = /\b[0-9a-f]{0,4}(:[0-9a-f]{0,4}){3,7}\b/i;
  for (const row of rows) {
    for (const text of textsOf(row)) {
      expect(text, `${row.action}: an e-mail address`).not.toContain("@");
      expect(text, `${row.action}: an IPv4 address`).not.toMatch(IPV4);
      expect(text, `${row.action}: an IPv6 address`).not.toMatch(IPV6);
    }
    const everything = JSON.stringify(row);
    for (const secret of [TEST_PASSWORD, ...secrets]) {
      expect(everything, `${row.action}: a secret or an address`).not.toContain(secret);
    }
  }
}

test.describe("the audit log", () => {
  test("notes who signed in, who switched a technician off, and a failed sign-in, without personal data", async ({
    page,
    technician,
    since,
  }) => {
    const unknownAddress = `e2e-audit-unknown-${Date.now()}@example.com`;
    const technicianId = await readProfileId(technician.email);
    const officeId = await readProfileId(BACKOFFICE.email);

    await test.step("a wrong password is noted as a failed sign-in, with no address", async () => {
      await signIn(page, { email: unknownAddress }, "een-verkeerd-wachtwoord-2026");
      await expect(page.locator("form").getByRole("status")).toContainText(
        "passen niet bij elkaar",
      );
      const failed = await findEvent(since, (row) => row.action === "login_failed", "login_failed");
      expect(failed).toMatchObject({
        outcome: "refused",
        actor_id: null,
        object_id: null,
        details: { reason: "invalid_credentials" },
      });
    });

    await test.step("backoffice signs in and switches the technician off", async () => {
      await signInAsBackoffice(page);
      await findEvent(
        since,
        (row) =>
          row.action === "login_succeeded" &&
          row.actor_id === officeId &&
          row.details?.role === "backoffice",
        "login_succeeded of backoffice",
      );

      await page.goto("/technicians");
      const row = page.getByRole("row", { name: new RegExp(technician.email) });
      const dialog = page.getByRole("dialog", { name: `${technician.fullName} uitschakelen?` });
      const trigger = row.getByRole("button", { name: "Uitschakelen" });
      await expect(async () => {
        if (!(await dialog.isVisible())) {
          await trigger.click();
        }
        await expect(dialog).toBeVisible({ timeout: 2_000 });
      }).toPass();
      await dialog.getByRole("button", { name: "Uitschakelen" }).click();
      await expect(page.getByRole("status")).toContainText("is uitgeschakeld");

      const deactivated = await findEvent(
        since,
        (event) => event.action === "technician_deactivated" && event.object_id === technicianId,
        "technician_deactivated",
      );
      expect(deactivated).toMatchObject({
        outcome: "success",
        actor_id: officeId,
        object_type: "profile",
      });
    });

    await test.step("no row holds an address, an IP address or a password", async () => {
      await expectNoPersonalData(since, [
        unknownAddress,
        technician.email,
        technician.email.split("@")[0]!,
        BACKOFFICE.email,
        BACKOFFICE.email.split("@")[0]!,
      ]);
    });
  });

  test("notes an export with the period and the number of rows, and no customer data", async ({
    page,
    technician,
    token,
    since,
  }) => {
    const customerId = await createCustomer(`${token} Bakkerij`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
    });
    const [number] = await createTasksWithStatus(technician.email, BACKOFFICE.email, customerId, [
      { status: "completed", scheduledDate: "2032-03-01", workedMinutes: 75 },
    ]);
    // A day of its own per project: the export of one test must not hold the task of the other.
    const month = test.info().project.name.endsWith("webkit") ? "08" : "07";
    const day = `2032-${month}-${test.info().project.name.startsWith("mobile") ? "22" : "20"}`;
    await setTaskCompletedAt(number!, new Date(`${day}T10:00:00Z`));
    const officeId = await readProfileId(BACKOFFICE.email);

    await signInAsBackoffice(page);
    await page.goto(`/tasks/export?from=${day}&to=${day}`);
    await page.locator('form[data-hydrated="true"]').waitFor();
    await downloadFrom(page, page.getByRole("button", { name: "Download" }));

    const exported = await findEvent(
      since,
      (row) =>
        row.action === "tasks_exported" &&
        row.actor_id === officeId &&
        row.details?.from === day &&
        row.details?.to === day,
      "tasks_exported",
    );
    expect(exported).toMatchObject({
      outcome: "success",
      object_id: null,
      details: { from: day, to: day, scope: "completed", row_count: 1 },
    });
    await expectNoPersonalData(since, [token, "Gasthuisstraat", technician.email]);
  });

  test("notes an invitation, with the new profile and no name or address", async ({
    page,
    inviteeEmail,
    since,
  }) => {
    const officeId = await readProfileId(BACKOFFICE.email);
    await signInAsBackoffice(page);
    await page.goto("/technicians");
    const dialog = page.getByRole("dialog", { name: "Technieker toevoegen" });
    const trigger = page.getByRole("button", { name: "Technieker toevoegen" });
    await expect(async () => {
      if (!(await dialog.isVisible())) {
        await trigger.click();
      }
      await expect(dialog).toBeVisible({ timeout: 2_000 });
    }).toPass();
    await dialog.locator('form[data-hydrated="true"]:visible').waitFor();
    await dialog.getByLabel(/^Naam/).fill("Yana Audit");
    await dialog.getByLabel(/^E-mailadres/).fill(inviteeEmail);
    await dialog.getByRole("button", { name: "Uitnodiging versturen" }).click();
    await expect(page.getByRole("status")).toContainText(`Uitnodiging verstuurd naar`);

    const inviteeId = await readProfileId(inviteeEmail);
    const invited = await findEvent(
      since,
      (row) => row.action === "technician_invited" && row.object_id === inviteeId,
      "technician_invited",
    );
    expect(invited).toMatchObject({
      outcome: "success",
      actor_id: officeId,
      object_type: "profile",
    });
    await expectNoPersonalData(since, [
      inviteeEmail,
      inviteeEmail.split("@")[0]!,
      "Yana Audit",
      BACKOFFICE.email,
    ]);
  });

  test("notes a change of a customer by the names of the fields, never the values", async ({
    page,
    token,
    since,
  }) => {
    const customerId = await createCustomer(`${token} Bakkerij`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
      phone: "014 41 22 87",
    });
    const officeId = await readProfileId(BACKOFFICE.email);
    await signInAsBackoffice(page);
    await page.goto(`/customers/${customerId}`);
    await expect(page.getByRole("heading", { level: 1, name: `${token} Bakkerij` })).toBeVisible();
    await page.locator('form[data-hydrated="true"]:visible').waitFor();
    await page.getByLabel("Gemeente").fill("Retie");
    await page.getByRole("button", { name: "Klant bewaren" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Klant bewaard." })).toBeVisible();

    const updated = await findEvent(
      since,
      (row) => row.action === "customer_updated" && row.object_id === customerId,
      "customer_updated",
    );
    expect(updated).toMatchObject({
      outcome: "success",
      actor_id: officeId,
      object_type: "customer",
      details: { changed_fields: ["city"] },
    });
    await expectNoPersonalData(since, [token, "Retie", "Gasthuisstraat", "014 41 22 87"]);
  });

  test("notes a request for a new password with the profile only, and nothing that names the address", async ({
    page,
    technician,
    since,
  }) => {
    const technicianId = await readProfileId(technician.email);
    await page.goto("/forgot-password");
    await page.locator('form[data-hydrated="true"]:visible').waitFor();
    await page.getByLabel("E-mailadres").fill(technician.email);
    await page.getByRole("button", { name: "Stuur mij een link" }).click();
    await expect(page.getByRole("status")).toContainText("Als dit e-mailadres bij ons gekend is");

    const requested = await findEvent(
      since,
      (row) => row.action === "password_reset_requested" && row.object_id === technicianId,
      "password_reset_requested",
    );
    expect(requested).toMatchObject({ outcome: "success", actor_id: null, object_type: "profile" });
    await expectNoPersonalData(since, [technician.email, technician.email.split("@")[0]!]);
  });
});
