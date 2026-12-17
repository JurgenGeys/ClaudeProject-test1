/**
 * Retention of the audit log (ADR-0007, "Bewaartermijn"). Plain constants and one pure decision,
 * without imports, so they are easy to test and to read in one place.
 */

/** Rows older than this are removed (decision Jurgen, 16/12/2026). */
export const AUDIT_RETENTION_MONTHS = 12;

/**
 * The database refuses to delete a row younger than this, whatever the application thinks the
 * retention is (the trigger of migration `0009_audit_events_append_only`). Keep the two equal; a
 * database test proves the trigger, a unit test proves that the retention is longer than this.
 */
export const AUDIT_DELETE_FLOOR_DAYS = 90;

/** The clean-up runs at most once per hour per server process (no cron, as with `auth_attempts`). */
export const AUDIT_CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

/** Whether the clean-up is due: never run in this process yet, or the last run is an hour ago. */
export function isCleanupDue(lastRunMs: number | null, nowMs: number): boolean {
  return lastRunMs === null || nowMs - lastRunMs >= AUDIT_CLEANUP_INTERVAL_MS;
}
