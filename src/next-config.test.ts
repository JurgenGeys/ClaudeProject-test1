import { describe, expect, it } from "vitest";

import nextConfig from "../next.config";

describe("next.config security settings", () => {
  it("does not announce the framework in an X-Powered-By header", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it("sets the static security headers on every address, also /_next/static", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const everywhere = rules.find((rule) => rule.source === "/:path*");
    expect(everywhere).toBeDefined();
    const keys = everywhere?.headers.map((header) => header.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        "X-Content-Type-Options",
        "X-Frame-Options",
        "Referrer-Policy",
        "Permissions-Policy",
      ]),
    );
  });

  it("lets the stricter rule of the invitation link come after the general one", async () => {
    // Next.js applies the matching rules in order and the later one wins for the same header.
    const rules = (await nextConfig.headers?.()) ?? [];
    const general = rules.findIndex((rule) => rule.source === "/:path*");
    const confirm = rules.findIndex((rule) => rule.source === "/auth/confirm");
    expect(confirm).toBeGreaterThan(general);
    const referrer = rules[confirm].headers.find((header) => header.key === "Referrer-Policy");
    expect(referrer?.value).toBe("no-referrer");
  });
});
