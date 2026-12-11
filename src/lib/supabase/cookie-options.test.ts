import { describe, expect, it } from "vitest";

import {
  isSecureRequest,
  SESSION_COOKIE_MAX_AGE_SECONDS,
  sessionCookieOptions,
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
