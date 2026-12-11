import { expect, type BrowserContext, type Page } from "@playwright/test";

const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;

/** The Supabase session cookies (`sb-<project>-auth-token`, possibly in chunks `.0`, `.1`). */
export async function sessionCookies(context: BrowserContext) {
  return (await context.cookies()).filter(({ name }) => name.startsWith("sb-"));
}

/**
 * Checks the attributes of every session cookie of the browser: HttpOnly, SameSite=Lax, Path=/,
 * a lifetime of at most 7 days (the library default is 400) and Secure exactly when the app is
 * opened over https (the tests run on plain http, where Secure must stay off).
 * Also proves that JavaScript on the page cannot read the session.
 */
export async function expectSecureSessionCookies(
  context: BrowserContext,
  page: Page,
  baseURL: string,
): Promise<void> {
  const cookies = await sessionCookies(context);
  expect(cookies.length).toBeGreaterThan(0);
  const now = Date.now() / 1000;
  for (const cookie of cookies) {
    expect(cookie.name, "cookie name").toMatch(/^sb-[a-z0-9-]+-auth-token(\.[0-9]+)?$/);
    expect(cookie.httpOnly, `${cookie.name} HttpOnly`).toBe(true);
    expect(cookie.sameSite, `${cookie.name} SameSite`).toBe("Lax");
    expect(cookie.path, `${cookie.name} Path`).toBe("/");
    expect(cookie.secure, `${cookie.name} Secure`).toBe(new URL(baseURL).protocol === "https:");
    expect(cookie.expires, `${cookie.name} has an expiry date`).toBeGreaterThan(0);
    expect(cookie.expires - now, `${cookie.name} lifetime`).toBeLessThanOrEqual(
      SEVEN_DAYS_SECONDS + 60,
    );
    expect(cookie.expires - now, `${cookie.name} lifetime`).toBeGreaterThan(
      SEVEN_DAYS_SECONDS - 3600,
    );
  }
  const visibleToScripts = await page.evaluate(() => document.cookie);
  expect(visibleToScripts).not.toContain("sb-");
}
