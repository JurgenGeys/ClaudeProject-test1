import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { getAll, deleteCookie, cookieDomain } = vi.hoisted(() => ({
  getAll: vi.fn(),
  deleteCookie: vi.fn(),
  cookieDomain: { value: undefined as string | undefined },
}));
// The real options, plus a domain when a test asks for one.
vi.mock("@/lib/supabase/cookie-options", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/supabase/cookie-options")>();
  return {
    ...original,
    sessionCookieOptions: (secure: boolean) => ({
      ...original.sessionCookieOptions(secure),
      ...(cookieDomain.value ? { domain: cookieDomain.value } : {}),
    }),
  };
});
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll, delete: deleteCookie }) }));

import { endLocalSession, pathForSignedOutVisitor } from "./login-redirect";

beforeEach(() => {
  getAll.mockReset();
  deleteCookie.mockReset();
  cookieDomain.value = undefined;
});

describe("pathForSignedOutVisitor", () => {
  it("goes straight to the login page without session cookies", async () => {
    getAll.mockReturnValue([{ name: "theme", value: "dark" }]);
    expect(await pathForSignedOutVisitor()).toBe("/login");
  });

  it("clears leftover session cookies first", async () => {
    getAll.mockReturnValue([{ name: "sb-local-auth-token", value: "x" }]);
    expect(await pathForSignedOutVisitor()).toBe("/auth/clear-session");
  });
});

describe("endLocalSession", () => {
  const cookiesPresent = [
    { name: "sb-local-auth-token.0", value: "a" },
    { name: "sb-local-auth-token.1", value: "b" },
    { name: "theme", value: "dark" },
  ];

  function expectOnlySessionCookiesDeleted() {
    // Removed with the path (and domain) of the options that write the cookies.
    expect(deleteCookie).toHaveBeenCalledWith(
      expect.objectContaining({ name: "sb-local-auth-token.0", path: "/" }),
    );
    expect(deleteCookie).toHaveBeenCalledWith(
      expect.objectContaining({ name: "sb-local-auth-token.1", path: "/" }),
    );
    expect(deleteCookie).toHaveBeenCalledTimes(2);
  }

  it("signs out locally and removes the session cookies", async () => {
    getAll.mockReturnValue(cookiesPresent);
    const signOut = vi.fn().mockResolvedValue({ error: null });
    await expect(endLocalSession({ auth: { signOut } })).resolves.toBe(true);
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expectOnlySessionCookiesDeleted();
  });

  it("removes the cookies with the domain they were written with (issue #172)", async () => {
    cookieDomain.value = "example.test";
    getAll.mockReturnValue(cookiesPresent);
    const signOut = vi.fn().mockResolvedValue({ error: null });
    await endLocalSession({ auth: { signOut } });
    expect(deleteCookie).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "sb-local-auth-token.0",
        path: "/",
        domain: "example.test",
      }),
    );
  });

  it("still removes the cookies when signOut returns an error", async () => {
    getAll.mockReturnValue(cookiesPresent);
    const signOut = vi.fn().mockResolvedValue({ error: new Error("auth unreachable") });
    // Auth did not confirm: the caller must keep any restriction on that session (issue #41).
    await expect(endLocalSession({ auth: { signOut } })).resolves.toBe(false);
    expectOnlySessionCookiesDeleted();
  });

  it("still removes the cookies when signOut throws", async () => {
    getAll.mockReturnValue(cookiesPresent);
    const signOut = vi.fn().mockRejectedValue(new Error("network down"));
    await expect(endLocalSession({ auth: { signOut } })).resolves.toBe(false);
    expectOnlySessionCookiesDeleted();
  });
});
