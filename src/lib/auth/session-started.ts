import "server-only";

import { sql } from "drizzle-orm";

import type { Database } from "@/db/client";
import { z } from "@/lib/zod";

const sessionIdSchema = z.uuid();

/**
 * The moment that an Auth session was created, which is the moment of signing in
 * (`auth.sessions.created_at`, ADR-0008), or `null` when it cannot be known: no valid session id,
 * no such session, or a value that is not a number. Callers must not read `null` as "fine".
 *
 * Read as `extract(epoch ...)`: the same UTC seconds whether Supabase declares the column as
 * `timestamptz` or `timestamp`, so no driver or time zone setting can shift it. Reads
 * `auth.sessions` in the same database, like `auth.users` elsewhere.
 */
export async function readSessionStartedAt(
  db: Pick<Database, "execute">,
  sessionId: string,
): Promise<Date | null> {
  if (!sessionIdSchema.safeParse(sessionId).success) {
    return null;
  }
  const rows = await db.execute<{ started: number | string | null }>(
    sql`select extract(epoch from created_at)::float8 as started from auth.sessions where id = ${sessionId}::uuid`,
  );
  const started = Number(rows[0]?.started);
  return rows[0]?.started == null || !Number.isFinite(started) ? null : new Date(started * 1000);
}
