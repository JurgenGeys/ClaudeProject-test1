import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { isQuarterHour } from "./checks";
import { profiles } from "./profiles";

/**
 * The place where the technicians leave in the morning and return to (calendar A40). There is
 * exactly one, hence a table with one row (`id` is always 1). The street can be a home address,
 * so it is personal data.
 */
export const depot = pgTable(
  "depot",
  {
    id: smallint("id").primaryKey().default(1),
    street: text("street").notNull(),
    postalCode: text("postal_code").notNull(),
    city: text("city").notNull(),
    // Also the version of the depot, like for customers: a database trigger
    // (`depot_set_updated_at`, migration 0013, ADR-0003) sets it on every update.
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    updatedBy: uuid("updated_by")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
  },
  (table) => [check("depot_single_row", sql`${table.id} = 1`)],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

/**
 * A start time that differs from the technician's default for one day (US-27 AC-2). Going back
 * to the default removes the row. A new column that refers to `profiles` here or in `depot`
 * belongs in `revokeInvitationProfile` too.
 */
export const technicianDayStarts = pgTable(
  "technician_day_starts",
  {
    technicianId: uuid("technician_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    day: date("day", { mode: "string" }).notNull(),
    startTime: time("start_time").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    updatedBy: uuid("updated_by")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
  },
  (table) => [
    primaryKey({ columns: [table.technicianId, table.day] }),
    // The calendar reads the deviations of all technicians in a period.
    index("technician_day_starts_day_idx").on(table.day),
    check("technician_day_starts_start_time_quarter", isQuarterHour(table.startTime)),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

export type Depot = typeof depot.$inferSelect;
export type TechnicianDayStart = typeof technicianDayStarts.$inferSelect;
