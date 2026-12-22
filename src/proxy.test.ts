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
