/**
 * Security response headers (audit finding M3, issue #109).
 *
 * Two places set them, because each can do what the other cannot:
 * - `next.config.ts` (`staticSecurityHeaders`): headers that never change, for every address
 *   including `/_next/static/*` files (the proxy does not run for those).
 * - `src/proxy.ts` (`contentSecurityPolicy`, `STRICT_TRANSPORT_SECURITY`): headers that depend on
 *   the environment or the request: the CSP differs between development and production, and HSTS
 *   only makes sense over https.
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
  // Site isolation: no other site may open this one in a window, or embed its files. Answers ZAP
  // rule 90004, which wants all three. The app embeds nothing from other sites. COEP is
  // `credentialless` (not `require-corp`): the app does not need cross-origin isolation, so it
  // should not break when a later page loads a cross-origin resource. Such a resource is then
  // fetched without cookies instead of being blocked for lack of a CORP header. Example: images
  // from Supabase Storage; they would also need that origin in `img-src` of the CSP below.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
  {
    key: "Permissions-Policy",
    value: DISABLED_FEATURES.map((feature) => `${feature}=()`).join(", "),
  },
];

export type ContentSecurityPolicyOptions = {
  /** `next dev` needs `'unsafe-eval'` for React's error stacks; a production build does not. */
  isDevelopment: boolean;
};

/**
 * Headers of `/sw.js` (ADR-0013). A service worker runs under the CSP of its own response, and it
 * needs less than a page. `no-cache`: a new version, or one that removes itself, arrives at once.
 */
export const serviceWorkerHeaders: Header[] = [
  {
    key: "Content-Security-Policy",
    value: "default-src 'self'; script-src 'self'; connect-src 'self'",
  },
  { key: "Cache-Control", value: "no-cache" },
];

/**
 * The Content-Security-Policy of a response. As strict as this application allows:
 * - Scripts: only files of the app itself, plus inline scripts (`'unsafe-inline'`). Next.js starts
 *   React with inline scripts. The nonce approach of the Next.js documentation does not work here:
 *   with `cacheComponents` (Partial Prerendering) the static shell is built before any request
 *   exists, so its scripts cannot carry a nonce and the browser blocks them (tried: no page
 *   hydrates). The data in those inline scripts is different on every request, so hashes are not
 *   possible either. Accepted risk (decision of Jurgen, 19/12/2026, ADR-0009, issue #127): a strict
 *   policy was investigated and rejected to keep the static shell and the speed. The remaining
 *   directives still stop scripts and plugins from other sites, requests to other sites, framing, a foreign `<base>` and forms that post elsewhere. They do not stop an
 *   injected inline script from navigating the page. No `'unsafe-eval'` in production.
 * - Styles: own files plus inline styles (`'unsafe-inline'`). A hash is not possible: the
 *   `<style>` that `react-remove-scroll` (under every Radix dialog, via `react-style-singleton`)
 *   injects into the page at runtime has no fixed content. With `script-src 'unsafe-inline'` already
 *   allowed, an inline style adds a negligible extra risk. Without it, every modal dialog (9 in the
 *   app) would break in production.
 * - Images, fonts, everything else: the app itself (`data:` for small inline images).
 * - `connect-src 'self'`: the browser only talks to the app itself. It never talks to Supabase:
 *   all data and sign-in go through Server Actions (`src/lib/supabase/browser.ts` is not imported
 *   anywhere). When a Client Component starts to call Supabase, add its origin here.
 * - `worker-src` and `manifest-src`: the app itself (the service worker and the web app manifest).
 *   Said explicitly so that a later change of `default-src` or `script-src` does not silently
 *   change what may run as a service worker (ADR-0013).
 * - No plugins, no frames of others, no `<base>`, forms only to the app itself.
 */
export function contentSecurityPolicy(options: ContentSecurityPolicyOptions): string {
  const { isDevelopment } = options;
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/**
 * HSTS: for two years the browser only uses https for this host. Without `includeSubDomains`: the
 * application does not control the other subdomains of the customer's domain.
 */
export const STRICT_TRANSPORT_SECURITY = "max-age=63072000";
