import { afterEach, describe, expect, it, vi } from "vitest";

import { hasSignOutMarker, setSignOutMarker, signOutCookie } from "./sign-out-marker";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("BT-O06: the marker cookie follows the Secure rule of the session cookies", () => {
  it.each([
    [true, "__Host-sign_out_pending"],
    [false, "sign_out_pending"],
  ])("with secure %s it is called %s", (secure, name) => {
    expect(signOutCookie(secure)).toEqual({
      name,
      attributes: { path: "/", secure, sameSite: "lax" },
    });
  });

  it.each([
    ["https:", "__Host-sign_out_pending=1; Path=/; Secure; SameSite=Lax; Max-Age=604800"],
    ["http:", "sign_out_pending=1; Path=/; SameSite=Lax; Max-Age=604800"],
  ])("the phone sets it for a page on %s", (protocol, cookie) => {
    vi.stubGlobal("location", { protocol });
    const write = vi.spyOn(document, "cookie", "set").mockImplementation(() => {});
    setSignOutMarker();
    expect(write).toHaveBeenCalledExactlyOnceWith(cookie);
  });

  it.each([
    ["https:", "__Host-sign_out_pending=1", true],
    ["https:", "sign_out_pending=1", false],
    ["http:", "sign_out_pending=1", true],
    ["http:", "__Host-sign_out_pending=1", false],
  ])("on %s the cookie %s counts: %s", (protocol, cookie, expected) => {
    vi.stubGlobal("location", { protocol });
    vi.spyOn(document, "cookie", "get").mockReturnValue(`other=1; ${cookie}`);
    expect(hasSignOutMarker()).toBe(expected);
  });
});
