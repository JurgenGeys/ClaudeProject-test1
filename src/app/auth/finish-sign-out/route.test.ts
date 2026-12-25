import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { signOut, getAllCookies, deleteCookie, setCookie } = vi.hoisted(() => ({
  signOut: vi.fn(),
  getAllCookies: vi.fn(),
  deleteCookie: vi.fn(),
  setCookie: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { signOut } }),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: getAllCookies, delete: deleteCookie, set: setCookie }),
}));

import { GET } from "./route";

const request = ({ isMarked = true, query = "" } = {}) =>
  new NextRequest(`http://localhost:3000/auth/finish-sign-out${query}`, {
    headers: isMarked ? { cookie: "sign_out_pending=1" } : {},
  });

const MARKER_REMOVAL = [
  "sign_out_pending",
  "",
  { path: "/", secure: false, sameSite: "lax", maxAge: 0 },
];

/** As it arrives on Vercel: http behind the load balancer, https for the visitor. */
const httpsRequest = (cookie: string) =>
  new NextRequest("http://localhost:3000/auth/finish-sign-out", {
    headers: { cookie, "x-forwarded-proto": "https" },
  });

beforeEach(() => {
  vi.resetAllMocks();
  signOut.mockResolvedValue({ error: null });
  getAllCookies.mockReturnValue([{ name: "sb-local-auth-token" }, { name: "other" }]);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("BT-O06: GET /auth/finish-sign-out", () => {
  it.each(["", "?retry=1"])("does nothing without the marker cookie (%j)", async (query) => {
    const response = await GET(request({ isMarked: false, query }));
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
    expect(signOut).not.toHaveBeenCalled();
    expect(deleteCookie).not.toHaveBeenCalled();
    expect(setCookie).not.toHaveBeenCalled();
  });

  it("ends this session only, removes the cookies and shows G1", async () => {
    const response = await GET(request());
    expect(signOut).toHaveBeenCalledExactlyOnceWith({ scope: "local" });
    expect(deleteCookie).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ name: "sb-local-auth-token" }),
    );
    expect(setCookie).toHaveBeenCalledExactlyOnceWith(...MARKER_REMOVAL);
    expect(response.headers.get("location")).toBe("http://localhost:3000/login?reason=signed-out");
  });

  it("removes the `__Host-` marker as Secure over https", async () => {
    await GET(httpsRequest("__Host-sign_out_pending=1"));
    expect(setCookie).toHaveBeenCalledExactlyOnceWith("__Host-sign_out_pending", "", {
      path: "/",
      secure: true,
      sameSite: "lax",
      maxAge: 0,
    });
  });

  it("ignores a marker without the `__Host-` prefix over https", async () => {
    await GET(httpsRequest("sign_out_pending=1"));
    expect(signOut).not.toHaveBeenCalled();
    expect(setCookie).not.toHaveBeenCalled();
  });

  it("removes the cookies also when Auth cannot be reached", async () => {
    signOut.mockRejectedValue(new Error("offline"));
    await GET(request());
    expect(deleteCookie).toHaveBeenCalledOnce();
    expect(setCookie).toHaveBeenCalledExactlyOnceWith(...MARKER_REMOVAL);
  });

  it("answers the second attempt itself with a fixed page, so there is no loop", async () => {
    vi.stubEnv("NEXT_PUBLIC_COMPANY_NAME", "Fris & <Air>");
    vi.stubEnv("COMPANY_PHONE", "014 00 00 00");
    const response = await GET(request({ query: "?retry=1" }));
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(signOut).toHaveBeenCalledOnce();
    expect(setCookie).toHaveBeenCalledExactlyOnceWith(...MARKER_REMOVAL);
    expect(html).toContain("De app kon het uitloggen niet afronden.");
    expect(html).not.toContain("gewist");
    expect(html).not.toContain("<script");
    expect(html).toContain('href="/login?reason=signed-out"');
    expect(html).toContain('href="tel:014000000"');
    expect(html).toContain("Fris &amp; &lt;Air&gt;");
  });

  it("offers no call button without a phone number", async () => {
    vi.stubEnv("COMPANY_PHONE", "");
    const html = await (await GET(request({ query: "?retry=1" }))).text();
    expect(html).not.toContain("tel:");
    expect(html).toContain("bel kantoor");
  });
});
