import { assertLocalSupabase } from "../src/lib/supabase/local-only";

import { STATIC_USERS } from "./support/test-users";
import { clearAllAuthAttempts, ensureUser } from "./support/users";

/** Creates the users the tests sign in with, once per run, through the admin API and Drizzle. */
export default async function globalSetup(): Promise<void> {
  // Hard stop before anything is created: never run against a real Supabase project.
  assertLocalSupabase(process.env);
  // Rows of an earlier run (also an aborted one) must not count in this run.
  await clearAllAuthAttempts();
  for (const user of STATIC_USERS) {
    await ensureUser(user);
  }
}
