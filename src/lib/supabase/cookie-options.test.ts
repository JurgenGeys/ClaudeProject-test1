import { describe, expect, it, vi } from "vitest";

import {
  isSecureRequest,
  SESSION_COOKIE_MAX_AGE_SECONDS,
  sessionCookieOptions,
  sessionCookiesToWrite,
  shouldUseSecureCookies,
  withSessionLifetime,
} from "./cookie-options";

describe("sessionCookieOptions", () => {
  it("makes the cookie HttpOnly, SameSite=Lax, for the whole site and limited to 7 days", () => {
    expect(sessionCookieOptions(true)).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    expect(SESSION_COOKIE_MAX_AGE_SECONDS).toBe(604_800);
  });

  it("leaves Secure off for plain http, and keeps every other attribute", () => {
    const options = sessionCookieOptions(false);
    expect(options.secure).toBe(false);
    expect(options.httpOnly).toBe(true);
    expect(options.sameSite).toBe("lax");
  });
});

describe("isSecureRequest", () => {
  it("trusts x-forwarded-proto first (the app sits behind a proxy on Vercel)", () => {
    expect(isSecureRequest("https", "http:")).toBe(true);
    expect(isSecureRequest("http", "https:")).toBe(false);
  });

  it("uses the first value of a list and ignores case and spaces", () => {
    expect(isSecureRequest(" HTTPS , http", "http:")).toBe(true);
    expect(isSecureRequest("http, https", "https:")).toBe(false);
  });

  it("falls back to the protocol of the request address", () => {
    expect(isSecureRequest(null, "https:")).toBe(true);
    expect(isSecureRequest(null, "http:")).toBe(false);
    expect(isSecureRequest("", "https:")).toBe(true);
  });

  it("is not secure when nothing is known", () => {
    expect(isSecureRequest(null)).toBe(false);
  });
});

describe("withSessionLifetime", () => {
  it("replaces the 400 days of the library by the session lifetime and keeps the rest", () => {
    expect(withSessionLifetime({ httpOnly: true, path: "/", maxAge: 400 * 24 * 60 * 60 })).toEqual({
      httpOnly: true,
      path: "/",
      maxAge: 604_800,
    });
  });

  it("leaves the removal of a cookie (maxAge 0) alone", () => {
    expect(withSessionLifetime({ path: "/", maxAge: 0 })).toEqual({ path: "/", maxAge: 0 });
  });
});

describe("shouldUseSecureCookies", () => {
  it("is secure behind https, by header or by the protocol of the address", () => {
    expect(shouldUseSecureCookies("https", "http:", undefined)).toBe(true);
    expect(shouldUseSecureCookies(null, "https:", undefined)).toBe(true);
  });

  it("is secure when SITE_URL is https, even when the request says nothing or http", () => {
    expect(shouldUseSecureCookies(null, undefined, "https://planning.frisair.be")).toBe(true);
    expect(shouldUseSecureCookies("http", "http:", " HTTPS://planning.frisair.be ")).toBe(true);
  });

  it("stays off for plain http and a local SITE_URL, so local development and CI keep working", () => {
    expect(shouldUseSecureCookies(null, "http:", "http://localhost:3000")).toBe(false);
    expect(shouldUseSecureCookies(null, undefined, "http://127.0.0.1:3000")).toBe(false);
    expect(shouldUseSecureCookies(null, undefined, undefined)).toBe(false);
    expect(shouldUseSecureCookies(null, undefined, "")).toBe(false);
  });

  it("reads SITE_URL from the environment by default", () => {
    vi.stubEnv("SITE_URL", "https://planning.frisair.be");
    expect(shouldUseSecureCookies(null)).toBe(true);
    vi.stubEnv("SITE_URL", "http://localhost:3000");
    expect(shouldUseSecureCookies(null)).toBe(false);
    vi.unstubAllEnvs();
  });
});

describe("sessionCookiesToWrite", () => {
  const fresh = { httpOnly: true, secure: true, path: "/", maxAge: 34_560_000 };
  const existing = [
    { name: "sb-a-auth-token.0", value: "old0" },
    { name: "sb-a-auth-token.1", value: "old1" },
    { name: "sb-a-auth-token.2", value: "old2" },
    { name: "sb-b-auth-token", value: "other" },
    { name: "theme", value: "dark" },
  ];

  it("writes the unchanged pieces of a split session again with the new options", () => {
    const result = sessionCookiesToWrite(
      [{ name: "sb-a-auth-token.0", value: "new0", options: fresh }],
      existing,
    );
    const options = { ...fresh, maxAge: 604_800 };
    expect(result).toEqual([
      { name: "sb-a-auth-token.0", value: "new0", options },
      { name: "sb-a-auth-token.1", value: "old1", options },
      { name: "sb-a-auth-token.2", value: "old2", options },
    ]);
  });

  it("never touches other cookies, also not other sessions", () => {
    const names = sessionCookiesToWrite(
      [{ name: "sb-a-auth-token.0", value: "new0", options: fresh }],
      existing,
    ).map(({ name }) => name);
    expect(names).not.toContain("sb-b-auth-token");
    expect(names).not.toContain("theme");
  });

  it("does not write a piece again that the library removes in the same call", () => {
    const result = sessionCookiesToWrite(
      [
        { name: "sb-a-auth-token.0", value: "new0", options: fresh },
        { name: "sb-a-auth-token.2", value: "", options: { ...fresh, maxAge: 0 } },
      ],
      existing,
    );
    expect(result.filter(({ name }) => name === "sb-a-auth-token.2")).toEqual([
      { name: "sb-a-auth-token.2", value: "", options: { ...fresh, maxAge: 0 } },
    ]);
    expect(result.map(({ name }) => name)).toEqual([
      "sb-a-auth-token.0",
      "sb-a-auth-token.2",
      "sb-a-auth-token.1",
    ]);
  });

  it("keeps removing when the whole session is removed: nothing is written back", () => {
    const gone = { ...fresh, maxAge: 0 };
    const result = sessionCookiesToWrite(
      [
        { name: "sb-a-auth-token.0", value: "", options: gone },
        { name: "sb-a-auth-token.1", value: "", options: gone },
      ],
      existing,
    );
    expect(result).toEqual([
      { name: "sb-a-auth-token.0", value: "", options: gone },
      { name: "sb-a-auth-token.1", value: "", options: gone },
    ]);
    // Even a piece that is not in the call is not brought back by a removal.
    expect(
      sessionCookiesToWrite([{ name: "sb-a-auth-token.0", value: "", options: gone }], existing),
    ).toHaveLength(1);
  });

  it("treats the unsplit name and its numbered pieces as one item", () => {
    const options = { ...fresh, maxAge: 604_800 };
    expect(
      sessionCookiesToWrite([{ name: "sb-b-auth-token.0", value: "n", options: fresh }], existing),
    ).toEqual([
      { name: "sb-b-auth-token.0", value: "n", options },
      { name: "sb-b-auth-token", value: "other", options },
    ]);
  });
});
