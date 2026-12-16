import "server-only";

import { and, eq, lt, ne, or, sql } from "drizzle-orm";

import type { Database } from "@/db/client";
import { recoverySessions } from "@/db/schema";

/**
 * The upkeep of `recovery_sessions` (issues #40 and #42). A row restricts one Auth session, so a
 * row may only go when that session cannot be used any more, or when it is the very session that
 * is done with its restriction. Deleting the row of a living session turns it into a normal one.
 */

/**
 * The moment on the database clock, the same clock that wrote `verified_at`. Read it BEFORE ending
 * other sessions and pass it to `deleteEndedRecoveryRows`.
 */
export async function readDatabaseTime(db: Pick<Database, "execute">): Promise<Date> {
  // As epoch milliseconds, so the driver's date parsing is not involved. Rounded down: the
  // earlier moment is the safe one for `deleteEndedRecoveryRows`.
  const rows = await db.execute<{ ms: number }>(
    sql`select floor(extract(epoch from clock_timestamp()) * 1000)::float8 as ms`,
  );
  return new Date(Number(rows[0].ms));
}

/**
 * Removes the rows that a successful password reset makes obsolete: the row of the session that
 * chose the password, and the rows of this user that were confirmed before `signedOutAfter` (the
 * moment that was read before `signOut({ scope: "others" })`). Those sessions were ended with
 * the others. A link that was confirmed after that moment has a session that is still alive, so
 * its row stays (issue #40); without this bound a confirmation that lands exactly between the
 * sign-out and this delete would lose its restriction.
 */
export async function deleteEndedRecoveryRows(
  db: Pick<Database, "delete">,
  options: { userId: string; ownSessionId: string; signedOutAfter: Date },
): Promise<void> {
  await db
    .delete(recoverySessions)
    .where(
      or(
        eq(recoverySessions.sessionId, options.ownSessionId),
        and(
          eq(recoverySessions.userId, options.userId),
          lt(recoverySessions.verifiedAt, options.signedOutAfter),
        ),
      ),
    );
}

/**
 * Removes the rows whose Auth session no longer exists (signed out, replaced, or removed by Auth):
 * nobody can use such a session, so nothing is restricted by its row any more (issue #42). That
 * covers everyone who closed the screen without choosing a password and then signed out, and the
 * rows that a failed sign-out left behind (issue #41). Rows of sessions that are still alive,
 * expired or not, are never touched.
 *
 * Runs at every confirmation of a link (`confirmLink`), so the table cannot grow without bound
 * and no scheduled job is needed. It reads `auth.sessions` of Supabase Auth, in the same database,
 * like `auth.users` elsewhere.
 *
 * Safe when `auth.sessions` looks empty or invisible (a changed schema, missing privileges, a
 * different database): `currentSessionId` is the session that was just created, so it must exist
 * in `auth.sessions`. When it does not, `auth.sessions` cannot be trusted and nothing is deleted.
 * The new session's own row is never deleted either.
 */
export async function deleteRecoveryRowsOfEndedSessions(
  db: Pick<Database, "delete">,
  options: { currentSessionId: string },
): Promise<void> {
  const current = options.currentSessionId;
  await db
    .delete(recoverySessions)
    .where(
      and(
        ne(recoverySessions.sessionId, current),
        sql`exists (select 1 from auth.sessions where auth.sessions.id = ${current})`,
        sql`not exists (select 1 from auth.sessions where auth.sessions.id = ${recoverySessions.sessionId})`,
      ),
    );
}
