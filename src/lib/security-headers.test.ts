import { describe, expect, it } from "vitest";

import nextConfig from "../../next.config";

import {
  contentSecurityPolicy,
  serviceWorkerHeaders,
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

const production = { isDevelopment: false };

describe("contentSecurityPolicy", () => {
  const policy = directives(contentSecurityPolicy(production));

  it("forbids framing, plugins, a <base> of others and forms that post elsewhere", () => {
    expect(policy.get("frame-ancestors")).toEqual(["'none'"]);
    expect(policy.get("object-src")).toEqual(["'none'"]);
    expect(policy.get("base-uri")).toEqual(["'self'"]);
    expect(policy.get("form-action")).toEqual(["'self'"]);
  });

  it("only lets the browser connect to the app itself (it never talks to Supabase)", () => {
    expect(policy.get("connect-src")).toEqual(["'self'"]);
  });

  it("says explicitly that a worker and the manifest only come from the app itself", () => {
    expect(policy.get("worker-src")).toEqual(["'self'"]);
    expect(policy.get("manifest-src")).toEqual(["'self'"]);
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

  it("allows inline styles, which the dialogs need (react-remove-scroll injects a <style>)", () => {
    expect(policy.get("style-src")).toEqual(["'self'", "'unsafe-inline'"]);
    expect(policy.has("style-src-attr")).toBe(false);
  });

  it("allows eval in development only (React error stacks)", () => {
    const development = directives(contentSecurityPolicy({ ...production, isDevelopment: true }));
    expect(development.get("script-src")).toContain("'unsafe-eval'");
    expect(policy.get("script-src")).not.toContain("'unsafe-eval'");
  });

  it("names no other site anywhere", () => {
    const values = [...policy.values()].flat();
    expect(values.some((value) => /^(https?:|wss?:|\*)/.test(value))).toBe(false);
  });
});

describe("serviceWorkerHeaders", () => {
  const byKey = new Map(serviceWorkerHeaders.map(({ key, value }) => [key, value]));

  it("gives the service worker a stricter policy than a page, without inline or eval", () => {
    const policy = byKey.get("Content-Security-Policy") ?? "";
    expect(directives(policy)).toEqual(
      new Map([
        ["default-src", ["'self'"]],
        ["script-src", ["'self'"]],
        ["connect-src", ["'self'"]],
      ]),
    );
    expect(policy).not.toContain("unsafe");
  });

  it("makes the browser ask for a new version every time", () => {
    expect(byKey.get("Cache-Control")).toBe("no-cache");
  });

  it("is what next.config.ts sends for /sw.js", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    expect(rules.find(({ source }) => source === "/sw.js")?.headers).toEqual(serviceWorkerHeaders);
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
    expect(byKey.get("Cross-Origin-Embedder-Policy")).toBe("credentialless");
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
  it("is valid for two years and does not cover subdomains", () => {
    expect(STRICT_TRANSPORT_SECURITY).toBe("max-age=63072000");
    expect(STRICT_TRANSPORT_SECURITY).not.toContain("includeSubDomains");
  });
});
