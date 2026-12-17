import type { NextConfig } from "next";

import { staticSecurityHeaders } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  /* config options here */
  // No `X-Powered-By: Next.js` header (audit finding M3).
  poweredByHeader: false,
  // SPIKE option A: cacheComponents (and partialPrefetching, which needs it) switched off.
  async headers() {
    return [
      {
        // Every address, also the files under /_next/static (the proxy does not run for those).
        // Listed first: for a header that two rules set, the later rule (below) wins.
        source: "/:path*",
        headers: staticSecurityHeaders,
      },
      {
        // The address of the invitation link holds a one-time token.
        source: "/auth/confirm",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
