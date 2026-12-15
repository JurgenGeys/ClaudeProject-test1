import { test as base, expect, type BrowserContext } from "@playwright/test";

import { clearAuthAttempts } from "./users";

/**
 * The `test` that every end-to-end spec imports (instead of `test` from `@playwright/test`).
 * On top of the normal one it has an automatic fixture that fails a test when the browser blocks
 * something on a page of the test's own context because of the security headers (issue #109):
 * - a Content-Security-Policy violation (the DOM event `securitypolicyviolation`, which also covers
 *   an inline `<style>` or `<script>` that the policy refuses), and
 * - a request that the browser refuses because of the response headers (`ERR_BLOCKED_BY_RESPONSE`,
 *   which Cross-Origin-Embedder/Resource-Policy cause; `ERR_BLOCKED_BY_CSP` for the policy itself).
 * A blocked style or script does not always break what a test looks at, so a console message or a
 * visible result is not enough: the event and the failed request are the proof.
 *
 * Not covered: pages in a context that a test makes itself with `browser.newContext()` (call
 * `watchSecurityViolations` on it when that matters), and requests of the `request` fixture.
 */

const BINDING = "__reportSecurityViolation";

/** `https://host/path`, without a query or fragment: those can hold a one-time token. */
function withoutQuery(url: string): string {
  try {
    const { origin, pathname } = new URL(url);
    return `${origin}${pathname}`;
  } catch {
    return url.split(/[?#]/)[0] || "inline";
  }
}

/**
 * Starts collecting violations on every page of the context (also after navigations, and in
 * frames). Returns a function that gives what was collected so far.
 */
export async function watchSecurityViolations(context: BrowserContext): Promise<() => string[]> {
  const found: string[] = [];
  // A binding, not a variable on `window`: it survives navigations and runs before the page's scripts.
  await context.exposeFunction(BINDING, (text: string) => {
    found.push(text);
  });
  await context.addInitScript((binding) => {
    document.addEventListener("securitypolicyviolation", (event) => {
      const report = (window as unknown as Record<string, (text: string) => void>)[binding];
      const blocked = event.blockedURI || "inline";
      report(
        `CSP violation: ${event.violatedDirective} blocked ${blocked.split(/[?#]/)[0]} on ${event.documentURI.split(/[?#]/)[0]}`,
      );
    });
  }, BINDING);
  context.on("requestfailed", (request) => {
    const error = request.failure()?.errorText ?? "";
    if (/ERR_BLOCKED_BY_(RESPONSE|CSP)/.test(error)) {
      found.push(`Blocked request: ${error} ${withoutQuery(request.url())}`);
    }
  });
  return () => [...found];
}

export const test = base.extend<{ securityViolations: void; authAttempts: void }>({
  // After every test: empty the counter of the limits on signing in (ADR-0005), so wrong passwords
  // of one test do not count against the next one (see `clearAuthAttempts`).
  authAttempts: [
    async ({}, use) => {
      await use();
      await clearAuthAttempts();
    },
    { auto: true },
  ],
  securityViolations: [
    async ({ context }, use) => {
      const collected = await watchSecurityViolations(context);
      await use();
      expect(collected(), "the browser blocked something because of the security headers").toEqual(
        [],
      );
    },
    { auto: true },
  ],
});

export { expect };
