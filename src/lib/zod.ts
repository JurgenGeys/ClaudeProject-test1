import { z } from "zod";

/**
 * Zod with its JIT compiler switched off. Import `z` from here, never from "zod" (a test checks it).
 *
 * Why: when a schema is created, Zod probes whether the page may use `eval` (`new Function("")`,
 * caught when it throws). Under our Content-Security-Policy (no `'unsafe-eval'`, see
 * `src/lib/security-headers.ts`) the browser refuses that and reports a `securitypolicyviolation`
 * on every page that creates a schema, although the throw is caught. `jitless` skips the probe.
 * It only turns off a speed optimisation for object schemas; validation is the same, and the
 * forms and Server Actions here parse small objects. This must run before the first schema is
 * created, which is why every module imports `z` from this file.
 */
z.config({ jitless: true });

export { z };
