import type { FullConfig } from "@playwright/test";

import { assertLocalSupabase } from "../src/lib/supabase/local-only";

import { STATIC_USERS } from "./support/test-users";
import { clearAllAuthAttempts, ensureUser } from "./support/users";
import { warmUpApplication } from "./support/warm-up";

/** Creates the users the tests sign in with, once per run, through the admin API and Drizzle. */
export default async function globalSetup(config: FullConfig): Promise<void> {
  // Hard stop before anything is created: never run against a real Supabase project.
  assertLocalSupabase(process.env);
  // Rows of an earlier run (also an aborted one) must not count in this run.
  await clearAllAuthAttempts();
  for (const user of STATIC_USERS) {
    await ensureUser(user);
  }
  // The first requests of a run are slow (production build, loaded on first use): do them here,
  // not in the first test. It signs in, so the counter of attempts is emptied again afterwards.
  const baseURL = config.projects[0]?.use.baseURL;
  if (!baseURL) {
    throw new Error("The Playwright config has no baseURL to warm up.");
  }
  await warmUpApplication(baseURL);
  await clearAllAuthAttempts();
}
