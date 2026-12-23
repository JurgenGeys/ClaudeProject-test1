import { expect, type APIResponse } from "@playwright/test";

import { signIn } from "./support/sign-in";
import { test } from "./support/test";
import { BACKOFFICE, type TestUser } from "./support/test-users";
import {
  createCustomer,
  createTasksWithStatus,
  ensureUser,
  removeCustomersNamed,
  removeTasksOf,
  removeUser,
  setTaskCompletedAt,
} from "./support/users";

// Security headers (audit finding M3, issue #109) per kind of address. That the Content-Security-
// Policy and the cross-origin headers do not break the application is checked in every e2e test:
// `./support/test` fails a test when the browser reports a CSP violation or blocks a request
// because of a response header. The tests of this file add the pages and the dialog that show it.

type Headers = Record<string, string>;

function expectSecurityHeaders(headers: Headers, { csp }: { csp: boolean }): void {
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("geolocation=()");
  expect(headers["permissions-policy"]).toContain("camera=()");
  expect(headers["permissions-policy"]).toContain("microphone=()");
  expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
  expect(headers["cross-origin-resource-policy"]).toBe("same-origin");
  expect(headers["cross-origin-embedder-policy"]).toBe("credentialless");
  expect(headers["x-powered-by"]).toBeUndefined();
  // Plain http on localhost: HSTS is only sent over https.
  expect(headers["strict-transport-security"]).toBeUndefined();
  if (csp) {
    const policy = headers["content-security-policy"];
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("base-uri 'self'");
    expect(policy).toContain("form-action 'self'");
    // The browser only talks to the app itself, never to Supabase.
    expect(policy).toContain("connect-src 'self';");
    // Dialogs inject a <style> element (react-remove-scroll).
    expect(policy).toContain("style-src 'self' 'unsafe-inline';");
    expect(policy).not.toContain("'unsafe-eval'");
  }
}

function headersOf(response: APIResponse): Headers {
  return response.headers();
}

type Fixtures = {
  /** A technician, a customer and one completed task on a day of this test only (CSV export). */
  exportDay: { day: string };
};

const withExport = test.extend<Fixtures>({
  exportDay: async ({}, run, testInfo) => {
    const random = Math.random().toString(36).slice(2, 8);
    const technician: TestUser = {
      email: `e2e-headers-${testInfo.project.name}-${Date.now()}-${random}@example.com`,
      fullName: `Hanna Headers ${random}`,
      role: "technician",
    };
    const prefix = `Zqxhdr${testInfo.project.name}${Date.now()}${random}`;
    await ensureUser(technician);
    const customerId = await createCustomer(`${prefix} Bakkerij`, BACKOFFICE.email, {
      street: "Gasthuisstraat 23",
      postalCode: "2300",
      city: "Turnhout",
    });
    const [number] = await createTasksWithStatus(technician.email, BACKOFFICE.email, customerId, [
      { status: "completed", scheduledDate: "2033-05-01", workedMinutes: 60 },
    ]);
    // A day of its own per project and worker: desktop and mobile run side by side.
    const month = testInfo.project.name.endsWith("webkit") ? "06" : "05";
    const day = `2033-${month}-${String(10 + (testInfo.project.name.startsWith("mobile") ? 10 : 0) + testInfo.parallelIndex).padStart(2, "0")}`;
    await setTaskCompletedAt(number, new Date(`${day}T10:00:00Z`));
    await run({ day });
    await removeCustomersNamed(prefix);
    await removeTasksOf(technician.email);
    await removeUser(technician.email);
  },
});

test.describe("security headers", () => {
  test("a public page has the headers and is interactive under the CSP", async ({ page }) => {
    const response = await page.goto("/login");
    expect(response?.status()).toBe(200);
    expectSecurityHeaders(response!.headers(), { csp: true });
    await page.locator('form[data-hydrated="true"]:visible').waitFor();
  });

  test("signed-in pages have the headers", async ({ page }) => {
    await signIn(page, BACKOFFICE);
    await expect(page).toHaveURL(/\/tasks$/);
    const response = await page.goto("/tasks/new");
    expect(response?.status()).toBe(200);
    expectSecurityHeaders(response!.headers(), { csp: true });
    await expect(page.getByRole("heading").first()).toBeVisible();
    for (const path of ["/customers", "/technicians", "/tasks/export"]) {
      const next = await page.goto(path);
      expect(next?.status()).toBe(200);
      await expect(page.getByRole("heading").first()).toBeVisible();
    }
  });

  test("a modal dialog opens under the CSP (react-remove-scroll injects a <style>)", async ({
    page,
  }) => {
    // The shared fixture of ./support/test fails this test when the browser blocks that style.
    await signIn(page, BACKOFFICE);
    await expect(page).toHaveURL(/\/tasks$/);
    const response = await page.goto("/technicians");
    expect(response?.status()).toBe(200);
    expectSecurityHeaders(response!.headers(), { csp: true });
    const dialog = page.getByRole("dialog", { name: "Technieker toevoegen" });
    const trigger = page.getByRole("button", { name: "Technieker toevoegen" });
    // The click does nothing before React is attached: repeat it until the dialog is open.
    await expect(async () => {
      if (!(await dialog.isVisible())) {
        await trigger.click();
      }
      await expect(dialog).toBeVisible({ timeout: 2_000 });
    }).toPass();
    // The injected <style> is what locks the scrolling behind the dialog: when the CSP blocks it,
    // the body keeps scrolling, and the fixture of ./support/test reports the violation.
    await expect(page.locator("body[data-scroll-locked]")).toHaveCount(1);
    await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("a static file under /_next/static is not sniffed", async ({ page, request }) => {
    const response = await page.goto("/login");
    expect(response?.status()).toBe(200);
    const stylesheet = await page.locator('link[rel="stylesheet"]').first().getAttribute("href");
    expect(stylesheet).toMatch(/^\/_next\/static\//);
    const file = await request.get(stylesheet!);
    expect(file.status()).toBe(200);
    const headers = headersOf(file);
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  withExport("a route handler (the CSV export) has the headers", async ({ page, exportDay }) => {
    await signIn(page, BACKOFFICE);
    await expect(page).toHaveURL(/\/tasks$/);
    const response = await page.request.get(
      `/tasks/export/download?from=${exportDay.day}&to=${exportDay.day}&scope=all`,
      { maxRedirects: 0 },
    );
    expect(response.status()).toBe(200);
    expect(headersOf(response)["content-type"]).toContain("text/csv");
    expectSecurityHeaders(headersOf(response), { csp: true });
  });

  test("the CSV export that finds nothing redirects, with the headers", async ({ page }) => {
    await signIn(page, BACKOFFICE);
    await expect(page).toHaveURL(/\/tasks$/);
    const response = await page.request.get(
      "/tasks/export/download?from=2001-01-01&to=2001-01-02&scope=all",
      { maxRedirects: 0 },
    );
    expect(response.status()).toBe(303);
    expectSecurityHeaders(headersOf(response), { csp: true });
  });

  test("an unknown address for a visitor (a redirect to the login) has the headers", async ({
    request,
  }) => {
    const unknown = await request.get("/this-page-does-not-exist", { maxRedirects: 0 });
    expect(unknown.status()).toBe(307);
    expectSecurityHeaders(unknown.headers(), { csp: true });
  });

  test("an unknown address for a signed-in user is a real 404 with the headers", async ({
    page,
  }) => {
    await signIn(page, BACKOFFICE);
    await expect(page).toHaveURL(/\/tasks$/);
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    expectSecurityHeaders(response!.headers(), { csp: true });
  });

  test("the invitation link keeps its own stricter rules", async ({ request }) => {
    const response = await request.get("/auth/confirm", { maxRedirects: 0 });
    const headers = response.headers();
    expect(headers["referrer-policy"]).toBe("no-referrer");
    expect(headers["cache-control"]).toBe("no-store");
    expect(headers["x-content-type-options"]).toBe("nosniff");
  });
});
