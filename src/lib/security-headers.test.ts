import { describe, expect, it } from "vitest";

import {
  contentSecurityPolicy,
  staticSecurityHeaders,
  STRICT_TRANSPORT_SECURITY,
} from "./security-headers";

function directives(policy: string): Map<string, string[]> {
  return new Map(
    policy.split("; ").map((part) => {
      const [name, ...values] = part.split(" ");
      return [name, values] as const;
    }),
  );
}

const production = { supabaseUrl: "https://abcdefgh.supabase.co", isDevelopment: false };

describe("contentSecurityPolicy", () => {
  const policy = directives(contentSecurityPolicy(production));

  it("forbids framing, plugins, a <base> of others and forms that post elsewhere", () => {
    expect(policy.get("frame-ancestors")).toEqual(["'none'"]);
    expect(policy.get("object-src")).toEqual(["'none'"]);
    expect(policy.get("base-uri")).toEqual(["'self'"]);
    expect(policy.get("form-action")).toEqual(["'self'"]);
  });

  it("only lets the app itself and the Supabase project be connected to", () => {
    expect(policy.get("connect-src")).toEqual(["'self'", "https://abcdefgh.supabase.co"]);
  });

  it("uses only the origin of the Supabase URL, not a path", () => {
    const withPath = directives(
      contentSecurityPolicy({ ...production, supabaseUrl: "http://127.0.0.1:54321/auth/v1" }),
    );
    expect(withPath.get("connect-src")).toEqual(["'self'", "http://127.0.0.1:54321"]);
  });

  it("falls back to the app itself for everything that is not listed", () => {
    expect(policy.get("default-src")).toEqual(["'self'"]);
    expect(policy.get("font-src")).toEqual(["'self'"]);
    expect(policy.get("img-src")).toEqual(["'self'", "data:"]);
  });

  it("allows no eval and no script from another site in production", () => {
    const scripts = policy.get("script-src") ?? [];
    expect(scripts).toEqual(["'self'", "'unsafe-inline'"]);
    expect(scripts).not.toContain("'unsafe-eval'");
    expect(scripts.some((value) => value.startsWith("http") || value === "*")).toBe(false);
  });

  it("allows no inline <style> element in production, only style attributes", () => {
    expect(policy.get("style-src")).toEqual(["'self'"]);
    expect(policy.get("style-src-attr")).toEqual(["'unsafe-inline'"]);
  });

  it("allows eval and inline styles in development only (React error stacks, hot reload)", () => {
    const development = directives(contentSecurityPolicy({ ...production, isDevelopment: true }));
    expect(development.get("script-src")).toContain("'unsafe-eval'");
    expect(development.get("style-src")).toContain("'unsafe-inline'");
  });

  it("rejects a Supabase URL that is not a URL", () => {
    expect(() => contentSecurityPolicy({ ...production, supabaseUrl: "nope" })).toThrow();
  });
});

describe("staticSecurityHeaders", () => {
  const byKey = new Map(staticSecurityHeaders.map(({ key, value }) => [key, value]));

  it("sets the fixed headers", () => {
    expect(byKey.get("X-Content-Type-Options")).toBe("nosniff");
    expect(byKey.get("X-Frame-Options")).toBe("DENY");
    expect(byKey.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });

  it("isolates the site from other sites", () => {
    expect(byKey.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(byKey.get("Cross-Origin-Resource-Policy")).toBe("same-origin");
    expect(byKey.get("Cross-Origin-Embedder-Policy")).toBe("require-corp");
  });

  it("switches off the browser features the app does not use", () => {
    const policy = byKey.get("Permissions-Policy") ?? "";
    for (const feature of ["camera", "microphone", "geolocation", "payment", "usb"]) {
      expect(policy).toContain(`${feature}=()`);
    }
  });

  it("lists every header once", () => {
    expect(byKey.size).toBe(staticSecurityHeaders.length);
  });
});

describe("STRICT_TRANSPORT_SECURITY", () => {
  it("is valid for two years", () => {
    expect(STRICT_TRANSPORT_SECURITY).toBe("max-age=63072000; includeSubDomains");
  });
});
