import type { NextConfig } from "next";

import { serviceWorkerHeaders, staticSecurityHeaders } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  /* config options here */
  // No `X-Powered-By: Next.js` header (audit finding M3).
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      {
        // Every address, also the files under /_next/static (the proxy does not run for those).
        // Listed first: for a header that two rules set, the later rule (below) wins.
        source: "/:path*",
        headers: staticSecurityHeaders,
      },
      {
        // Its own policy: the proxy, which sets the one of the pages, skips this file.
        source: "/sw.js",
        headers: serviceWorkerHeaders,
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
