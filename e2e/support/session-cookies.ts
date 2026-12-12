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

// `@supabase/ssr` stores the session as "base64-" + base64url(JSON) and splits it in pieces of at
// most this many characters (`MAX_CHUNK_SIZE` of the library).
const BASE64_PREFIX = "base64-";
const MAX_CHUNK_SIZE = 3180;
const FOUR_HUNDRED_DAYS_SECONDS = 400 * 24 * 60 * 60;

type StoredSession = { expires_at: number; [key: string]: unknown };

function pieceIndex(name: string): number {
  const match = /\.(\d+)$/.exec(name);
  return match ? Number(match[1]) : -1;
}

/** The session as the browser holds it (all pieces together), decoded. */
export async function readSession(context: BrowserContext): Promise<StoredSession> {
  const pieces = (await sessionCookies(context)).sort(
    (a, b) => pieceIndex(a.name) - pieceIndex(b.name),
  );
  const encoded = pieces.map(({ value }) => value).join("");
  expect(encoded.startsWith(BASE64_PREFIX), "session cookie encoding").toBe(true);
  return JSON.parse(
    Buffer.from(encoded.slice(BASE64_PREFIX.length), "base64url").toString("utf8"),
  ) as StoredSession;
}

/**
 * Makes the browser hold an expired session, in the shape of someone who signed in before the
 * cookies were made safe: cookie attributes of the library default (readable by scripts, 400 days).
 * The next page load makes the proxy refresh the session, and the refresh writes the cookies
 * again. Nothing is waited for: only the `expires_at` field of the cookie is moved to the past.
 * The refresh token is still valid, so the refresh works against the real (local) Auth server.
 */
export async function expireSessionLikeBefore(
  context: BrowserContext,
  baseURL: string,
): Promise<void> {
  const session = await readSession(context);
  const pieces = await sessionCookies(context);
  const baseName = pieces[0]!.name.replace(/\.\d+$/, "");
  const encoded =
    BASE64_PREFIX +
    Buffer.from(JSON.stringify({ ...session, expires_at: 1 }), "utf8").toString("base64url");

  for (const { name } of pieces) {
    await context.clearCookies({ name });
  }
  const chunks = encoded.match(new RegExp(`.{1,${MAX_CHUNK_SIZE}}`, "gs")) ?? [];
  await context.addCookies(
    chunks.map((value, index) => ({
      name: chunks.length === 1 ? baseName : `${baseName}.${index}`,
      value,
      url: baseURL,
      httpOnly: false,
      secure: false,
      sameSite: "Lax" as const,
      expires: Math.floor(Date.now() / 1000) + FOUR_HUNDRED_DAYS_SECONDS,
    })),
  );
}
