import {
  test as base,
  expect,
  type BrowserContext,
  type BrowserContextOptions,
} from "@playwright/test";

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
 * A test that needs a second browser context (another device) asks for the `newContext` fixture
 * instead of `browser.newContext()`: that context is watched in the same way and checked when the
 * test ends. ESLint (eslint.config.mjs) forbids `browser.newContext()` / `browser.newPage()` in the
 * specs, and forbids importing `test` from `@playwright/test`, so this guard cannot be bypassed
 * unnoticed.
 *
 * Not covered: requests of the `request` fixture (they have no page).
 */

/** Opens a browser context that is watched for security violations (see the fixture `newContext`). */
export type NewContext = (options?: BrowserContextOptions) => Promise<BrowserContext>;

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

/**
 * Gives a violation that happened just before the end of the test time to arrive: the binding
 * calls and failed requests are reported asynchronously, and a round trip to every open page
 * runs after them. A page that is already closed is skipped.
 */
async function settle(context: BrowserContext): Promise<void> {
  for (const page of context.pages()) {
    await page.evaluate(() => 0).catch(() => undefined);
  }
}

export const test = base.extend<{
  securityViolations: void;
  authAttempts: void;
  newContext: NewContext;
}>({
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
      await settle(context);
      expect(collected(), "the browser blocked something because of the security headers").toEqual(
        [],
      );
    },
    { auto: true },
  ],
  // A watched context for tests that need a second device. The test may close it itself: closing
  // first lets the last violations arrive. At the end of the test the violations of every context
  // that the test opened are checked and the context is closed.
  newContext: async ({ browser }, provide) => {
    const opened: { context: BrowserContext; collected: () => string[] }[] = [];
    await provide(async (options) => {
      const context = await browser.newContext(options);
      const collected = await watchSecurityViolations(context);
      const close = context.close.bind(context);
      context.close = async (closeOptions) => {
        await settle(context);
        await close(closeOptions);
      };
      opened.push({ context, collected });
      return context;
    });
    const violations: string[] = [];
    for (const { context, collected } of opened) {
      await settle(context);
      violations.push(...collected());
      await context.close();
    }
    expect(violations, "the browser blocked something because of the security headers").toEqual([]);
  },
});

export { expect };
