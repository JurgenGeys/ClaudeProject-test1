import { createBrowserClient } from "@supabase/ssr";

import { getSupabasePublicEnv } from "./env";

/**
 * NOT USED, and it can no longer see a session. The session cookies are HttpOnly since issue
 * #107 (`cookie-options.ts`), so this browser client cannot read them: it would always look
 * signed out. All session handling happens on the server (`server.ts`, `proxy.ts`). This
 * contradicts ADR-0002 rule 1 and the line in `docs/tech-stack.md` ("supabase-js in the browser
 * only for signing in, signing out and session handling"); both need an addition that Jurgen
 * decides on. Kept until then; remove it, or give it a purpose, with that decision.
 */
export function createSupabaseBrowserClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createBrowserClient(url, publishableKey);
}
