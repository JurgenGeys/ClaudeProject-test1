import { execFileSync } from "node:child_process";

import type { FullConfig } from "@playwright/test";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";

import { assertLocalDatabase, assertLocalSupabase } from "../../src/lib/supabase/local-only";
import { BACKOFFICE, TECHNICIAN } from "../support/test-users";
import { clearAllAuthAttempts, ensureUser } from "../support/users";
import { warmUpApplication } from "../support/warm-up";

import { withVolumeDb } from "./support";

/** Below this the database is something else than the volume seed (250 000 tasks). */
const MIN_VOLUME_TASKS = 200_000;
/** A technician of the seed has thousands of tasks (the busiest tens of thousands); above this the end-to-end technician is done. */
const MIN_TECHNICIAN_TASKS = 5000;

/**
 * Prepares the volume run: the two end-to-end users exist (through the admin API, like the other
 * specs), the database holds the volume seed (made now when it is not there yet), and the
 * technician of the tests has the work of the busiest technician of the seed, so that "Mijn taken"
 * is measured on the heaviest realistic history. Local databases only, like every end-to-end run.
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  assertLocalSupabase(process.env);
  assertLocalDatabase(process.env);
  await clearAllAuthAttempts();
  await ensureUser(BACKOFFICE);
  await ensureUser(TECHNICIAN);

  const taskCount = await withVolumeDb(async (client) => {
    const [row] = await client<{ total: number }[]>`select count(*)::int as total from tasks`;
    return row?.total ?? 0;
  });
  if (taskCount === 0) {
    // The same script as `pnpm volume:seed` (plain Node, it refuses a database that is not local).
    console.log("No volume data yet: seeding (about 20 s)...");
    execFileSync(
      process.execPath,
      ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "scripts/volume/seed-volume.mts"],
      { stdio: "inherit", env: process.env },
    );
  } else if (taskCount < MIN_VOLUME_TASKS) {
    throw new Error(
      `The database holds ${taskCount} tasks: not the volume seed and not empty. ` +
        "Start from a fresh database.",
    );
  }

  await withVolumeDb(async (client) => {
    // The tasks of the busiest seeded technician go to the end-to-end technician, once. A second
    // run finds the technician with a full history and leaves it alone: without this check it
    // would take the work of the next busiest technician as well, and the numbers would drift.
    const [{ owned }] = await client<{ owned: number }[]>`
      select count(*)::int as owned from tasks
      where assignee_id = (select id from profiles where email = ${TECHNICIAN.email})`;
    if (owned < MIN_TECHNICIAN_TASKS) {
      await drizzle(client).execute(sql`
        update tasks set assignee_id = (select id from profiles where email = ${TECHNICIAN.email})
        where assignee_id = (
          select t.assignee_id from tasks t
          join profiles p on p.id = t.assignee_id and p.email like 'volume-%'
          group by t.assignee_id order by count(*) desc limit 1)`);
    }
    await client.unsafe("vacuum analyze public.tasks");
  });

  const baseURL = config.projects[0]?.use.baseURL;
  if (!baseURL) {
    throw new Error("The Playwright config has no baseURL to warm up.");
  }
  await warmUpApplication(baseURL);
  await clearAllAuthAttempts();
}
