import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { getAuthState, signOut, deleteCookie, getAllCookies, written, failWrite, order } =
  vi.hoisted(() => ({
    getAuthState: vi.fn(),
    signOut: vi.fn(),
    deleteCookie: vi.fn(),
    getAllCookies: vi.fn(),
    /** The rows that the route handed to the database (`audit_events`). */
    written: [] as unknown[],
    failWrite: { on: false },
    /** The order of the two things that matter: the event, then the revocation. */
    order: [] as string[],
  }));
// The real audit writer runs (checks the event against the list); only the database is fake.
vi.mock("@/db/client", () => ({
  getDb: () => ({
    insert: () => ({
      values: async (rows: unknown[]) => {
        order.push("write");
        if (failWrite.on) {
          throw new Error("database is down");
        }
        written.push(...rows);
      },
    }),
  }),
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

const USER_ID = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  vi.resetAllMocks();
  written.length = 0;
  order.length = 0;
  failWrite.on = false;
  signOut.mockImplementation(async () => {
    order.push("signOut");
    return { error: null };
  });
  getAllCookies.mockReturnValue([{ name: "sb-local-auth-token" }, { name: "other" }]);
});

describe("GET /auth/session-expired", () => {
  it("notes session_expired for the profile of the session (actor and object, nothing else), before it revokes", async () => {
    getAuthState.mockResolvedValue({ status: "session-expired", userId: USER_ID });
    await GET(request());
    expect(written).toEqual([
      {
        actorId: USER_ID,
        action: "session_expired",
        outcome: "refused",
        objectType: "profile",
        objectId: USER_ID,
        details: null,
      },
    ]);
    expect(order).toEqual(["write", "signOut"]);
  });

  it("still revokes the session, removes the cookies and redirects when the event cannot be written (safety before logging)", async () => {
    getAuthState.mockResolvedValue({ status: "session-expired", userId: USER_ID });
    failWrite.on = true;
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = await GET(request());
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(deleteCookie).toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("http://localhost:3000/login?reason=expired");
    expect(String(log.mock.calls[0])).toContain("session_expired");
    log.mockRestore();
  });

  it("revokes only this session at Supabase, removes the cookies and shows the login page with the reason", async () => {
    getAuthState.mockResolvedValue({ status: "session-expired", userId: USER_ID });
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
    getAuthState.mockResolvedValue({ status: "session-expired", userId: USER_ID });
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
    expect(written).toEqual([]);
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
  });

  it("does nothing for a visitor without a session", async () => {
    getAuthState.mockResolvedValue({ status: "unauthenticated" });
    const response = await GET(request());
    expect(signOut).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
  });
});
