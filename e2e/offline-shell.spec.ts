import type { Page } from "@playwright/test";

import { signInAs } from "./support/sign-in";
import { BACKOFFICE, TECHNICIAN } from "./support/test-users";
import { expect, test } from "./support/test";

/**
 * Manifest, service worker and offline navigation (design offline 8.2 and 8.3, ADR-0013). The
 * worker only exists in a production build, which is what these tests run against.
 */

/** The shell shows the saved tasks (see `offline-screens.spec.ts`). */
const SHELL_HEADING = { level: 1, name: "Mijn taken" } as const;

/** Waits until the worker controls the page: from then on it answers navigations. */
async function waitForServiceWorker(page: Page): Promise<void> {
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
}

/** The paths of everything in Cache Storage. */
function keptPaths(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const paths: string[] = [];
    for (const name of await caches.keys()) {
      const requests = await (await caches.open(name)).keys();
      paths.push(...requests.map((request) => new URL(request.url).pathname));
    }
    return paths.sort();
  });
}

const isAllowedInCache = (path: string) =>
  path === "/offline" ||
  path === "/manifest.webmanifest" ||
  path.startsWith("/apple-icon/") ||
  path.startsWith("/_next/static/");

test("a technician gets a service worker that keeps the shell and no pages or data", async ({
  page,
}) => {
  await signInAs(page, TECHNICIAN);
  await waitForServiceWorker(page);
  // Use the app, so that there is something a careless worker could have kept.
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Mijn taken" })).toBeVisible();

  const paths = await keptPaths(page);
  expect(paths).toContain("/offline");
  expect(paths.filter((path) => !isAllowedInCache(path))).toEqual([]);
});

test("without a connection the browser shows the offline shell instead of its own error", async ({
  page,
  context,
}) => {
  await signInAs(page, TECHNICIAN);
  await waitForServiceWorker(page);

  await context.setOffline(true);
  await page.goto("/my-tasks");
  await expect(page).toHaveURL("/offline#/");
  await expect(page.getByRole("heading", SHELL_HEADING)).toBeVisible();

  await page.goto("/my-tasks/1042");
  await expect(page).toHaveURL("/offline#/taak/1042");

  await page.goto("/offline?signed-out");
  await expect(page).toHaveURL("/offline?signed-out");
  await expect(page.getByRole("heading", SHELL_HEADING)).toBeVisible();

  await context.setOffline(false);
  await page.goto("/my-tasks");
  await expect(page).toHaveURL("/my-tasks");
  await expect(page.getByRole("heading", SHELL_HEADING)).toBeVisible();
});

test("a page that is not for the technician never becomes the shell", async ({
  page,
  context,
  browserName,
}) => {
  await signInAs(page, TECHNICIAN);
  await waitForServiceWorker(page);

  // Also on a device with a worker, an office page needs the network (#292).
  await context.setOffline(true);
  // Each engine has its own words for a navigation that fails without a connection.
  const failure =
    browserName === "webkit" ? "WebKit encountered an internal error" : "ERR_INTERNET_DISCONNECTED";
  await expect(page.goto("/tasks")).rejects.toThrow(failure);
  expect(page.url()).not.toContain("/offline");
});

test("the backoffice gets no service worker", async ({ page }) => {
  await signInAs(page, BACKOFFICE);
  await expect(page.getByRole("heading", { level: 1, name: "Taken" })).toBeVisible();
  // The registration would run right after hydration; give it the chance to show up.
  await page.waitForLoadState("networkidle");
  const registrations = await page.evaluate(
    async () => (await navigator.serviceWorker.getRegistrations()).length,
  );
  expect(registrations).toBe(0);
});

test("the app can be put on the home screen under the company name", async ({ page, request }) => {
  await page.goto("/login");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    "/manifest.webmanifest",
  );
  await expect(page.locator('link[rel="apple-touch-icon"]').first()).toBeAttached();

  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({
    name: "FrisAir Koeltechniek Planning",
    display: "standalone",
    start_url: "/my-tasks",
  });
  for (const icon of manifest.icons) {
    const response = await request.get(icon.src);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
  }

  const worker = await request.get("/sw.js");
  expect(worker.headers()["content-security-policy"]).toBe(
    "default-src 'self'; script-src 'self'; connect-src 'self'",
  );
  expect(worker.headers()["cache-control"]).toBe("no-cache");
});
