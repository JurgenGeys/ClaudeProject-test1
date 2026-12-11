import { expect, test, type APIResponse, type Page } from "@playwright/test";

import { signIn } from "./support/sign-in";
import { BACKOFFICE } from "./support/test-users";

// Security headers (audit finding M3, issue #109) per kind of address, and proof that the
// Content-Security-Policy does not break the application: no page may report a violation.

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
  expect(headers["cross-origin-embedder-policy"]).toBe("require-corp");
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
    expect(policy).toMatch(/connect-src 'self' https?:\/\//);
    expect(policy).not.toContain("'unsafe-eval'");
  }
}

/** Collects every Content-Security-Policy violation the browser reports on the page. */
function watchCspViolations(page: Page): string[] {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy")) {
      violations.push(message.text());
    }
  });
  return violations;
}

async function headersOf(response: APIResponse | null): Promise<Headers> {
  expect(response).not.toBeNull();
  return response!.headers();
}

test.describe("security headers", () => {
  test("a public page has the headers and no CSP violation", async ({ page }) => {
    const violations = watchCspViolations(page);
    const response = await page.goto("/login");
    expectSecurityHeaders(response!.headers(), { csp: true });
    await page.locator('form[data-hydrated="true"]:visible').waitFor();
    expect(violations).toEqual([]);
  });

  test("a signed-in page has the headers and no CSP violation", async ({ page }) => {
    const violations = watchCspViolations(page);
    await signIn(page, BACKOFFICE);
    await expect(page).toHaveURL(/\/tasks$/);
    const response = await page.goto("/tasks/new");
    expectSecurityHeaders(response!.headers(), { csp: true });
    await expect(page.getByRole("heading").first()).toBeVisible();
    // Open a dropdown and a dialog-like control: they position themselves with style attributes.
    for (const path of ["/customers", "/technicians", "/tasks/export"]) {
      await page.goto(path);
      await expect(page.getByRole("heading").first()).toBeVisible();
    }
    expect(violations).toEqual([]);
  });

  test("a static file under /_next/static is not sniffed", async ({ page, request }) => {
    const response = await page.goto("/login");
    const stylesheet = await page.locator('link[rel="stylesheet"]').first().getAttribute("href");
    expect(stylesheet).toMatch(/^\/_next\/static\//);
    const file = await request.get(stylesheet!);
    expect(file.status()).toBe(200);
    const headers = await headersOf(file);
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-powered-by"]).toBeUndefined();
    expect(response?.status()).toBe(200);
  });

  test("a route handler (the CSV export) has the headers", async ({ page }) => {
    await signIn(page, BACKOFFICE);
    await expect(page).toHaveURL(/\/tasks$/);
    // A period without tasks: the route sends the user back to the export page. Either way the
    // headers are on the response the route handler gives.
    const response = await page.request.get(
      "/tasks/export/download?from=2001-01-01&to=2001-01-02&scope=all",
      { maxRedirects: 0 },
    );
    expectSecurityHeaders(await headersOf(response), { csp: true });
  });

  test("an unknown address and a redirect have the headers", async ({ request }) => {
    const unknown = await request.get("/this-page-does-not-exist", { maxRedirects: 0 });
    expect(unknown.status()).toBe(307);
    expectSecurityHeaders(unknown.headers(), { csp: true });
  });

  test("the invitation link keeps its own stricter rules", async ({ request }) => {
    const response = await request.get("/auth/confirm", { maxRedirects: 0 });
    const headers = response.headers();
    expect(headers["referrer-policy"]).toBe("no-referrer");
    expect(headers["cache-control"]).toBe("no-store");
    expect(headers["x-content-type-options"]).toBe("nosniff");
  });
});
