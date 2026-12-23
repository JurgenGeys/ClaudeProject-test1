import postgres from "postgres";

import { assertLocalSupabase } from "../../src/lib/supabase/local-only";

/**
 * Waits for the depot (one row for the whole application) until no other test holds it: the
 * desktop projects of both browser engines change it. Returns the function that lets it go.
 */
export async function lockDepot(): Promise<() => Promise<void>> {
  assertLocalSupabase(process.env);
  // An advisory lock belongs to its connection: closing the connection releases it.
  const client = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
  await client`select pg_advisory_lock(hashtext('e2e-depot'))`;
  return () => client.end();
}
