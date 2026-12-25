import { NextRequest, NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const updateSession = vi.fn();
vi.mock("@/lib/supabase/proxy", () => ({
  updateSession: (request: NextRequest) => updateSession(request),
}));

import { config, proxy } from "./proxy";

const request = (url: string, headers: Record<string, string> = {}) =>
  new NextRequest(url, { headers });

beforeEach(() => {
  updateSession.mockReset();
  updateSession.mockImplementation(() => NextResponse.next());
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("proxy security headers", () => {
  it("sets the Content-Security-Policy on a page, without needing any environment", async () => {
    const response = await proxy(request("http://localhost:3000/login"));
    const csp = response.headers.get("Content-Security-Policy");
    expect(csp).toContain("connect-src 'self';");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it("also sets it on a redirect of the session check", async () => {
    updateSession.mockImplementation(() => NextResponse.redirect("http://localhost:3000/login"));
    const response = await proxy(request("http://localhost:3000/tasks"));
    expect(response.status).toBe(307);
    expect(response.headers.get("Content-Security-Policy")).toContain("default-src 'self'");
  });

  it("allows eval in development only", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const development = await proxy(request("http://localhost:3000/login"));
    expect(development.headers.get("Content-Security-Policy")).toContain("'unsafe-eval'");
    vi.stubEnv("NODE_ENV", "production");
    const production = await proxy(request("http://localhost:3000/login"));
    expect(production.headers.get("Content-Security-Policy")).not.toContain("'unsafe-eval'");
  });

  it("sets HSTS in production over https, also behind a load balancer", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const direct = await proxy(request("https://planning.example.be/login"));
    expect(direct.headers.get("Strict-Transport-Security")).toBe("max-age=63072000");
    const behindBalancer = await proxy(
      request("http://planning.example.be/login", { "x-forwarded-proto": "https" }),
    );
    expect(behindBalancer.headers.get("Strict-Transport-Security")).toBeTruthy();
  });

  it("sets no HSTS over plain http (local use and tests)", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const plain = await proxy(request("http://localhost:3000/login"));
    expect(plain.headers.get("Strict-Transport-Security")).toBeNull();
    const forwardedHttp = await proxy(
      request("https://planning.example.be/login", { "x-forwarded-proto": "http" }),
    );
    expect(forwardedHttp.headers.get("Strict-Transport-Security")).toBeNull();
  });

  it("sets no HSTS outside production", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const response = await proxy(request("https://localhost:3000/login"));
    expect(response.headers.get("Strict-Transport-Security")).toBeNull();
  });
});

describe("proxy matcher", () => {
  const matcher = new RegExp(`^${config.matcher[0]}$`);

  it.each(["/sw.js", "/manifest.webmanifest", "/apple-icon/180", "/apple-icon/512"])(
    "skips %s, which holds nothing of a user",
    (path) => {
      expect(matcher.test(path)).toBe(false);
    },
  );

  it.each(["/offline", "/my-tasks", "/sw.js/x", "/apple-icon/1800", "/tasks/manifest.webmanifest"])(
    "still runs for %s",
    (path) => {
      expect(matcher.test(path)).toBe(true);
    },
  );
});

describe("BT-O06: while a phone is signing out (design offline 8.5)", () => {
  const MARKER = "sign_out_pending=1";
  const SECURE_MARKER = "__Host-sign_out_pending=1";
  const FINISH = "http://localhost:3000/auth/finish-sign-out";

  const marked = (path: string, headers: Record<string, string> = {}, method = "GET") =>
    new NextRequest(`http://localhost:3000${path}`, {
      method,
      headers: {
        cookie: headers["x-forwarded-proto"] === "https" ? SECURE_MARKER : MARKER,
        ...headers,
      },
    });

  it.each([
    ["a navigation", "/my-tasks", { "sec-fetch-mode": "navigate" }, "GET"],
    ["a posted form without JavaScript", "/my-tasks", { "sec-fetch-mode": "navigate" }, "POST"],
    ["a GET of an older browser", "/my-tasks", {}, "GET"],
    [
      "a navigation to an API address",
      "/api/offline/v1/snapshot",
      { "sec-fetch-mode": "navigate" },
      "GET",
    ],
    ["a navigation to the shell", "/offline", { "sec-fetch-mode": "navigate" }, "GET"],
    ["the login page", "/login", { "sec-fetch-mode": "navigate" }, "GET"],
  ])(
    "sends %s on to the route that completes the sign-out",
    async (_case, path, headers, method) => {
      const response = await proxy(marked(path, headers, method));
      expect(response.status).toBe(303);
      expect(response.headers.get("location")).toBe(FINISH);
      expect(updateSession).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["a no-cors request", "/my-tasks", { "sec-fetch-mode": "no-cors" }, "GET"],
    ["a fetch", "/my-tasks", { "sec-fetch-mode": "cors" }, "GET"],
    ["an RSC request", "/my-tasks/1042", { rsc: "1", "sec-fetch-mode": "cors" }, "GET"],
    ["an RSC request without Sec-Fetch-Mode", "/my-tasks/1042", { rsc: "1" }, "GET"],
    ["a prefetch", "/my-tasks", { "next-router-prefetch": "1" }, "GET"],
    [
      "a Server Action",
      "/my-tasks/1042",
      { "next-action": "abc", "sec-fetch-mode": "cors" },
      "POST",
    ],
    ["a Server Action without Sec-Fetch-Mode", "/my-tasks/1042", { "next-action": "abc" }, "POST"],
    [
      "the snapshot, a public path",
      "/api/offline/v1/snapshot",
      { "sec-fetch-mode": "cors" },
      "GET",
    ],
    ["the snapshot without Sec-Fetch-Mode", "/api/offline/v1/snapshot", {}, "GET"],
    ["a POST that is no navigation", "/my-tasks", {}, "POST"],
    [
      "an RSC request for the signed-out page",
      "/login?reason=signed-out",
      { rsc: "1", "sec-fetch-mode": "cors" },
      "GET",
    ],
    [
      "a prefetch of the signed-out page",
      "/login?reason=signed-out",
      { "next-router-prefetch": "1" },
      "GET",
    ],
  ])("answers %s with 401 and runs nothing", async (_case, path, headers, method) => {
    const response = await proxy(marked(path, headers, method));
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "signed_out" });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-middleware-next")).toBeNull();
    expect(updateSession).not.toHaveBeenCalled();
  });

  it("lets the route through without refreshing the session", async () => {
    for (const path of ["/auth/finish-sign-out", "/auth/finish-sign-out?retry=1"]) {
      const response = await proxy(marked(path, { "sec-fetch-mode": "navigate" }));
      expect(response.headers.get("x-middleware-next")).toBe("1");
      expect(response.headers.get("Content-Security-Policy")).toContain("default-src 'self'");
    }
    expect(updateSession).not.toHaveBeenCalled();
  });

  it("asks for one more attempt when the cookie survived the route (no loop)", async () => {
    const response = await proxy(
      marked("/login?reason=signed-out", { "sec-fetch-mode": "navigate" }),
    );
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${FINISH}?retry=1`);
  });

  it.each([{ "sec-fetch-mode": "navigate" }, { "sec-fetch-mode": "cors" }] as Record<
    string,
    string
  >[])("puts CSP and HSTS on the early answer (%j)", async (headers) => {
    vi.stubEnv("NODE_ENV", "production");
    const response = await proxy(marked("/my-tasks", { "x-forwarded-proto": "https", ...headers }));
    expect(response.headers.get("Content-Security-Policy")).toContain("default-src 'self'");
    expect(response.headers.get("Strict-Transport-Security")).toBe("max-age=63072000");
  });

  it.each([
    ["without the prefix over https", MARKER, { "x-forwarded-proto": "https" }],
    ["with the prefix on plain http", SECURE_MARKER, {}],
  ] as [string, string, Record<string, string>][])(
    "does not take a marker %s",
    async (_case, cookie, headers) => {
      await proxy(marked("/my-tasks", { cookie, "sec-fetch-mode": "cors", ...headers }));
      expect(updateSession).toHaveBeenCalledOnce();
    },
  );

  it("takes only the `__Host-` marker when `SITE_URL` is https", async () => {
    vi.stubEnv("SITE_URL", "https://planning.example.com");
    const response = await proxy(
      marked("/my-tasks", { cookie: SECURE_MARKER, "sec-fetch-mode": "cors" }),
    );
    expect(response.status).toBe(401);
  });

  it("does nothing without the marker", async () => {
    await proxy(request("http://localhost:3000/my-tasks", { "sec-fetch-mode": "cors" }));
    expect(updateSession).toHaveBeenCalledOnce();
  });
});
