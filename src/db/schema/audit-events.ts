import { sql } from "drizzle-orm";
import { check, index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * The audit log (ADR-0007, issue #110): who did what, when, with which result. Append-only: a
 * trigger (migration `0009_audit_events_append_only`) refuses every `UPDATE`, every `TRUNCATE`,
 * and every `DELETE` of a row younger than 90 days, also for the owner of the table. Only the
 * clean-up after the retention period of 12 months can delete (`src/lib/audit/retention.ts`).
 *
 * Personal data, kept as small as possible: ids and moments only. Never an IP address, an
 * e-mail address, a name, free text, a secret or the old and new value of a field. The allowed
 * keys of `details` are fixed per event in `src/lib/audit/events.ts` (Zod, `.strict()`).
 *
 * `actor_id` and `object_id` deliberately have no foreign key (a deviation from the table in
 * ADR-0007, see its section "Aanvulling bij de bouw"): the log must outlive the rows it talks
 * about, a pending invitation can be revoked (its profile is deleted), and the end-to-end tests
 * remove their own users.
 *
 * Only the server (Drizzle) touches this table. Row Level Security is on and there are no
 * policies, and the migration revokes every privilege of `anon`, `authenticated` and `service_role`.
 */
export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // The clock of the database, never the application's (ASVS 7.3.4).
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    // `null` when the actor is unknown (a failed sign-in).
    actorId: uuid("actor_id"),
    // The allowed values are the TypeScript union in `src/lib/audit/events.ts`: no Postgres enum,
    // so a new event needs no migration of a type.
    action: text("action").notNull(),
    outcome: text("outcome").notNull(),
    // `task`, `customer` or `profile`.
    objectType: text("object_type"),
    objectId: uuid("object_id"),
    details: jsonb("details"),
  },
  (table) => [
    check("audit_events_action_length", sql`char_length(${table.action}) between 1 and 64`),
    check("audit_events_outcome_valid", sql`${table.outcome} in ('success', 'refused', 'failed')`),
    check(
      "audit_events_object_type_length",
      sql`${table.objectType} is null or char_length(${table.objectType}) between 1 and 32`,
    ),
    check(
      "audit_events_details_size",
      sql`${table.details} is null or pg_column_size(${table.details}) <= 2000`,
    ),
    // Clean-up and overviews.
    index("audit_events_occurred_at_idx").on(table.occurredAt),
    // "What happened of this kind?" (README, "Het auditlogboek raadplegen": auth_ban_repaired,
    // session_expired, exports, access_denied). Without it these queries read the whole log.
    index("audit_events_action_occurred_at_idx").on(table.action, table.occurredAt),
    // "What did this user do?"
    index("audit_events_actor_occurred_at_idx").on(table.actorId, table.occurredAt),
    // "What happened to this task?"
    index("audit_events_object_occurred_at_idx").on(
      table.objectType,
      table.objectId,
      table.occurredAt,
    ),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

export type AuditEventRow = typeof auditEvents.$inferSelect;
