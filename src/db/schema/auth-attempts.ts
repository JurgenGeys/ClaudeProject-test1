import { sql } from "drizzle-orm";
import { check, index, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { authAttemptKinds } from "../../lib/auth/attempt-kinds";

export const authAttemptKindEnum = pgEnum("auth_attempt_kind", authAttemptKinds);

/**
 * The counter behind the limits on signing in and on "wachtwoord vergeten" (ADR-0005, issue
 * #106). A short-lived list, not an audit log: rows older than 24 hours are removed on every
 * attempt (`attempt-limiter.ts`). Lifting a block marks rows with `cleared_at` instead of
 * removing them.
 *
 * Personal data, kept as small as possible (ADR-0005, "GDPR-overweging"): only the normalised
 * e-mail address and the IP address (IPv6 reduced to its /64 prefix), both in plain text, plus
 * the moment and the kind. No password, no user agent, no link to a profile. An address that
 * does not exist is stored like any other, so the counter shows no difference between known and
 * unknown accounts. There is deliberately no foreign key.
 *
 * Only the server (Drizzle) reads and writes this table. Row Level Security is on and there are
 * no policies, so the public Supabase API can do nothing with it.
 */
export const authAttempts = pgTable(
  "auth_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: authAttemptKindEnum("kind").notNull(),
    // Trimmed and lower-cased; 320 is the longest valid e-mail address.
    email: text("email").notNull(),
    // An IPv4 address, an IPv6 /64 prefix (`2001:db8:0:1::/64`) or `unknown`.
    ip: text("ip").notNull(),
    attemptedAt: timestamp("attempted_at", { withTimezone: true }).notNull().defaultNow(),
    // Set when the failed attempts of the account were lifted (backoffice, or a new password
    // after "wachtwoord vergeten", K11/K12, issue #144). A lifted row no longer counts for the
    // rules per account, but still counts for the rule per IP address; it is removed with the
    // others after 24 hours. `null` for every row that was not lifted.
    clearedAt: timestamp("cleared_at", { withTimezone: true }),
  },
  (table) => [
    check("auth_attempts_email_length", sql`char_length(${table.email}) between 1 and 320`),
    check("auth_attempts_ip_length", sql`char_length(${table.ip}) between 1 and 64`),
    index("auth_attempts_email_attempted_at_idx").on(table.email, table.attemptedAt),
    index("auth_attempts_ip_attempted_at_idx").on(table.ip, table.attemptedAt),
    index("auth_attempts_attempted_at_idx").on(table.attemptedAt),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

export type AuthAttempt = typeof authAttempts.$inferSelect;
