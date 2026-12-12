import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type SetAll = (
  cookies: { name: string; value: string; options: Record<string, unknown> }[],
  headers: Record<string, string>,
) => void;

const getClaims = vi.fn();
let setAll: SetAll | undefined;
let cookieOptions: Record<string, unknown> | undefined;

vi.mock("@supabase/ssr", () => ({
  createServerClient: (
    _url: string,
    _key: string,
    options: { cookies: { setAll: SetAll }; cookieOptions: Record<string, unknown> },
  ) => {
    setAll = options.cookies.setAll;
    cookieOptions = options.cookieOptions;
    return { auth: { getClaims } };
  },
}));

import { updateSession } from "./proxy";

const request = (path: string, method = "GET") =>
  new NextRequest(`http://localhost:3000${path}`, { method });

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubEnv("SITE_URL", "");
  getClaims.mockReset();
  setAll = undefined;
  cookieOptions = undefined;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("updateSession", () => {
  it("redirects a visitor without a session to the login page", async () => {
    getClaims.mockResolvedValue({ data: null, error: new Error("no session") });
    const response = await updateSession(request("/tasks?status=open"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/login");
  });

  it("lets a visitor without a session open the login page", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    const response = await updateSession(request("/login"));
    expect(response.headers.get("location")).toBeNull();
    expect(response.status).toBe(200);
  });

  it("leaves a signed-in user on the login page (the page itself decides, to avoid a loop)", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } }, error: null });
    const response = await updateSession(request("/login"));
    expect(response.headers.get("location")).toBeNull();
  });

  it("lets a signed-in user through to a protected page", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } }, error: null });
    const response = await updateSession(request("/tasks"));
    expect(response.headers.get("location")).toBeNull();
    expect(response.status).toBe(200);
  });

  it("writes a refreshed session to the response, also when it redirects", async () => {
    getClaims.mockImplementation(async () => {
      setAll?.([{ name: "sb-session", value: "new-token", options: { path: "/" } }], {
        "Cache-Control": "private, no-store",
      });
      return { data: { claims: { sub: "u1" } }, error: null };
    });

    const passed = await updateSession(request("/tasks"));
    expect(passed.cookies.get("sb-session")?.value).toBe("new-token");
    expect(passed.headers.get("Cache-Control")).toBe("private, no-store");

    getClaims.mockImplementation(async () => {
      setAll?.([{ name: "sb-session", value: "new-token", options: { path: "/" } }], {
        "Cache-Control": "private, no-store",
      });
      return { data: null, error: new Error("refresh failed") };
    });
    const redirected = await updateSession(request("/tasks"));
    expect(redirected.headers.get("location")).toBe("http://localhost:3000/login");
    expect(redirected.cookies.get("sb-session")?.value).toBe("new-token");
    expect(redirected.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("gives the session cookies the shared attributes, Secure only behind https", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    await updateSession(request("/login"));
    expect(cookieOptions).toMatchObject({ httpOnly: true, secure: false, sameSite: "lax" });
    expect(cookieOptions).toMatchObject({ path: "/", maxAge: 604_800 });

    await updateSession(
      new NextRequest("http://localhost:3000/login", {
        headers: { "x-forwarded-proto": "https" },
      }),
    );
    expect(cookieOptions).toMatchObject({ httpOnly: true, secure: true });
  });

  it("limits the lifetime of a written session cookie, whatever the library asks for", async () => {
    getClaims.mockImplementation(async () => {
      setAll?.(
        [
          { name: "sb-session", value: "new", options: { path: "/", maxAge: 34_560_000 } },
          { name: "sb-old", value: "", options: { path: "/", maxAge: 0 } },
        ],
        {},
      );
      return { data: { claims: { sub: "u1" } }, error: null };
    });
    const response = await updateSession(request("/tasks"));
    expect(response.cookies.get("sb-session")?.maxAge).toBe(604_800);
    expect(response.cookies.get("sb-old")?.maxAge).toBe(0);
  });

  it("is also Secure when SITE_URL is https, and not for a local http SITE_URL", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    vi.stubEnv("SITE_URL", "https://planning.frisair.be");
    await updateSession(request("/login"));
    expect(cookieOptions).toMatchObject({ secure: true });

    vi.stubEnv("SITE_URL", "http://localhost:3000");
    await updateSession(request("/login"));
    expect(cookieOptions).toMatchObject({ secure: false });
  });

  it("writes the unchanged piece of a split session again, but not a removed one", async () => {
    getClaims.mockImplementation(async () => {
      setAll?.(
        [
          { name: "sb-a-auth-token.0", value: "new0", options: { path: "/", maxAge: 34_560_000 } },
          { name: "sb-a-auth-token.3", value: "", options: { path: "/", maxAge: 0 } },
        ],
        {},
      );
      return { data: { claims: { sub: "u1" } }, error: null };
    });
    const req = request("/tasks");
    req.cookies.set("sb-a-auth-token.0", "old0");
    req.cookies.set("sb-a-auth-token.1", "old1");
    req.cookies.set("sb-a-auth-token.3", "old3");
    const response = await updateSession(req);
    expect(response.cookies.get("sb-a-auth-token.0")?.maxAge).toBe(604_800);
    expect(response.cookies.get("sb-a-auth-token.1")).toMatchObject({
      value: "old1",
      maxAge: 604_800,
      path: "/",
    });
    expect(response.cookies.get("sb-a-auth-token.3")?.maxAge).toBe(0);
  });
});
