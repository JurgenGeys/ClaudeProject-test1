/**
 * Security response headers (audit finding M3, issue #109).
 *
 * Two places set them, because each can do what the other cannot:
 * - `next.config.ts` (`staticSecurityHeaders`): headers that never change, for every address
 *   including `/_next/static/*` files (the proxy does not run for those).
 * - `src/proxy.ts` (`contentSecurityPolicy`, `STRICT_TRANSPORT_SECURITY`): headers that depend on
 *   the environment or the request: the CSP holds the Supabase URL (read at runtime, so this file
 *   needs no environment when `next.config.ts` loads it), and HSTS only makes sense over https.
 *
 * No `server-only` import: `next.config.ts` loads this file.
 */

export type Header = { key: string; value: string };

/**
 * Browser features the application does not use, switched off for the page and every frame in it.
 * The application uses none of them (checked in the code: no camera, microphone, location, file
 * capture or payment API). An empty list `()` means "no origin may use it".
 */
const DISABLED_FEATURES = [
  "accelerometer",
  "autoplay",
  "camera",
  "display-capture",
  "geolocation",
  "gyroscope",
  "hid",
  "magnetometer",
  "microphone",
  "midi",
  "payment",
  "publickey-credentials-get",
  "screen-wake-lock",
  "serial",
  "usb",
  "xr-spatial-tracking",
];

/** Headers that are the same for every response. `X-Powered-By` is switched off with `poweredByHeader: false`. */
export const staticSecurityHeaders: Header[] = [
  // The browser must trust the Content-Type of a response (no guessing that a file is a script).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Old browsers that do not know `frame-ancestors` of the CSP: nobody may put the app in a frame.
  { key: "X-Frame-Options", value: "DENY" },
  // Other sites only see the origin of the app, not the path. The invitation link has its own,
  // stricter rule in `next.config.ts` (`no-referrer`).
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Site isolation: no other site may open this one in a window, or embed its files. The app
  // embeds nothing from other sites (the Supabase calls are CORS requests, which these
  // headers do not block), so nothing is lost. Answers ZAP rule 90004.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
  {
    key: "Permissions-Policy",
    value: DISABLED_FEATURES.map((feature) => `${feature}=()`).join(", "),
  },
];

export type ContentSecurityPolicyOptions = {
  /** The Supabase project URL: the browser talks to it for signing in (`NEXT_PUBLIC_SUPABASE_URL`). */
  supabaseUrl: string;
  /** `next dev` needs `'unsafe-eval'` for React's error stacks; a production build does not. */
  isDevelopment: boolean;
};

/**
 * The Content-Security-Policy of a response. As strict as this application allows:
 * - Scripts: only files of the app itself, plus inline scripts (`'unsafe-inline'`). Next.js starts
 *   React with inline scripts. The nonce approach of the Next.js documentation does not work here:
 *   with `cacheComponents` (Partial Prerendering) the static shell is built before any request
 *   exists, so its scripts cannot carry a nonce and the browser blocks them (tried: no page
 *   hydrates). The data in those inline scripts is different on every request, so hashes are not
 *   possible either. The remaining directives still stop the attacks that matter most when XSS
 *   happens: no script from another site, no data sent to another site, no plugins, no framing.
 *   No `'unsafe-eval'` in production.
 * - Styles: own files only (Tailwind compiles to a CSS file). Inline `style` attributes (radix-ui
 *   positions popups that way) are allowed by `style-src-attr`, which only covers attributes.
 * - Images, fonts, everything else: the app itself (`data:` for small inline images).
 * - `connect-src`: the app and the Supabase project.
 * - No plugins, no frames of others, no `<base>`, forms only to the app itself.
 */
export function contentSecurityPolicy(options: ContentSecurityPolicyOptions): string {
  const { supabaseUrl, isDevelopment } = options;
  const supabaseOrigin = new URL(supabaseUrl).origin;
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    // Development injects styles in the page (hot reload); a production build uses CSS files.
    `style-src 'self'${isDevelopment ? " 'unsafe-inline'" : ""}`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self' ${supabaseOrigin}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/** HSTS: for two years the browser only uses https for this host and its subdomains. */
export const STRICT_TRANSPORT_SECURITY = "max-age=63072000; includeSubDomains";
