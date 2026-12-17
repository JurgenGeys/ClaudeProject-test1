import "server-only";

import { lt, sql } from "drizzle-orm";

import type { Database } from "@/db/client";
import { auditEvents } from "@/db/schema";
import { describeError } from "@/lib/describe-error";

import { checkAuditEvent, type AuditEvent, type AuditRowValues } from "./events";
import { AUDIT_RETENTION_MONTHS, isCleanupDue } from "./retention";

/**
 * What the audit log needs from the database: the plain database or a transaction. With a
 * transaction the event is part of the change it describes: both are saved, or neither.
 */
export type AuditDb = Pick<Database, "insert" | "delete" | "transaction">;

function valuesOf(row: AuditRowValues) {
  return {
    actorId: row.actorId,
    action: row.action,
    outcome: row.outcome,
    objectType: row.objectType,
    objectId: row.objectId,
    details: row.details,
  };
}

/** The last clean-up of this server process (module state; a new process starts again). */
let lastCleanupMs: number | null = null;

/** Only for tests: forget the last clean-up. */
export function resetAuditCleanup(): void {
  lastCleanupMs = null;
}

/**
 * Removes the rows past the retention period, at most once per hour per server process
 * (ADR-0007). It runs in a transaction of its own, which inside a transaction of the caller is a
 * savepoint: when the delete fails, only the delete is undone, and the event that was just
 * written stays. A failure is logged and never thrown. The database refuses to delete a row
 * younger than 90 days, so a wrong constant cannot wipe the recent log.
 */
async function cleanUpExpired(db: AuditDb, nowMs: number): Promise<void> {
  if (!isCleanupDue(lastCleanupMs, nowMs)) {
    return;
  }
  lastCleanupMs = nowMs;
  try {
    await db.transaction(async (inner) => {
      await inner
        .delete(auditEvents)
        .where(
          lt(
            auditEvents.occurredAt,
            sql`now() - interval '${sql.raw(String(AUDIT_RETENTION_MONTHS))} months'`,
          ),
        );
    });
  } catch (error) {
    console.error("Cleaning up the audit log failed:", describeError(error));
  }
}

/**
 * Writes events to the audit log (one `insert`). Throws when an event does not follow the list
 * (`checkAuditEvent`) or when the database refuses; the caller decides what that means (ADR-0007,
 * "Hoe schrijven"): inside a transaction a failure rolls the change back, which is what we want
 * for a change in our own database. The time is the database clock (column default).
 */
export async function recordAuditEvents(
  db: AuditDb,
  events: readonly AuditEvent[],
  now: Date = new Date(),
): Promise<void> {
  if (events.length === 0) {
    return;
  }
  // Check all of them before the first write, so a wrong event writes nothing.
  const rows = events.map((event) => valuesOf(checkAuditEvent(event)));
  await db.insert(auditEvents).values(rows);
  await cleanUpExpired(db, now.getTime());
}

/** Writes one event; see `recordAuditEvents`. This is the one function every action calls. */
export async function recordAuditEvent(
  db: AuditDb,
  event: AuditEvent,
  now: Date = new Date(),
): Promise<void> {
  await recordAuditEvents(db, [event], now);
}

/**
 * Like `recordAuditEvent`, but a failure only goes to the server log, with the name of the event
 * the ids and the kind of error (no values), and is never thrown. For what must not fail because
 * of the log (ADR-0007): signing in, and actions whose effect lies at Supabase Auth, where the
 * change has already happened when the event is written.
 */
export async function tryRecordAuditEvent(
  db: AuditDb,
  event: AuditEvent,
  now: Date = new Date(),
): Promise<void> {
  try {
    await recordAuditEvent(db, event, now);
  } catch (error) {
    // The ids (UUIDs) let somebody find what happened; no values and no addresses.
    console.error(
      `Writing audit event ${event.action} failed:`,
      describeError(error),
      JSON.stringify({ actor: event.actorId ?? null, object: event.objectId ?? null }),
    );
  }
}
