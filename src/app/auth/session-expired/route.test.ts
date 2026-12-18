import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { getAuthState, signOut, deleteCookie, getAllCookies } = vi.hoisted(() => ({
  getAuthState: vi.fn(),
  signOut: vi.fn(),
  deleteCookie: vi.fn(),
  getAllCookies: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ getAuthState }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { signOut } }),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: getAllCookies, delete: deleteCookie }),
}));

import { GET } from "./route";

const request = () => new NextRequest("http://localhost:3000/auth/session-expired");

beforeEach(() => {
  vi.resetAllMocks();
  signOut.mockResolvedValue({ error: null });
  getAllCookies.mockReturnValue([{ name: "sb-local-auth-token" }, { name: "other" }]);
});

describe("GET /auth/session-expired", () => {
  it("revokes only this session at Supabase, removes the cookies and shows the login page with the reason", async () => {
    getAuthState.mockResolvedValue({ status: "session-expired" });
    const response = await GET(request());
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(deleteCookie).toHaveBeenCalledWith({
      name: "sb-local-auth-token",
      path: "/",
      domain: undefined,
    });
    expect(deleteCookie).not.toHaveBeenCalledWith(expect.objectContaining({ name: "other" }));
    expect(response.headers.get("location")).toBe("http://localhost:3000/login?reason=expired");
  });

  it("still removes the cookies and goes to the login page when Supabase cannot be reached", async () => {
    getAuthState.mockResolvedValue({ status: "session-expired" });
    signOut.mockResolvedValue({ error: new Error("network") });
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = await GET(request());
    expect(deleteCookie).toHaveBeenCalledWith({
      name: "sb-local-auth-token",
      path: "/",
      domain: undefined,
    });
    expect(response.headers.get("location")).toBe("http://localhost:3000/login?reason=expired");
    expect(log).toHaveBeenCalledTimes(1);
    expect(String(log.mock.calls[0])).not.toContain("network");
    log.mockRestore();
  });

  it("does not sign out a user with a young session (a crafted link cannot end somebody's session)", async () => {
    getAuthState.mockResolvedValue({
      status: "authenticated",
      user: { id: "u1", email: "x@y.be", fullName: "X", role: "technician" },
    });
    const response = await GET(request());
    expect(signOut).not.toHaveBeenCalled();
    expect(deleteCookie).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
  });

  it("does nothing for a visitor without a session", async () => {
    getAuthState.mockResolvedValue({ status: "unauthenticated" });
    const response = await GET(request());
    expect(signOut).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
  });
});
