import { sql } from "drizzle-orm";
import {
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { runOutcomes, runTriggers } from "../../lib/invoicing/constants";
import { profiles } from "./profiles";

export const runTriggerEnum = pgEnum("run_trigger", runTriggers);
export const runOutcomeEnum = pgEnum("run_outcome", runOutcomes);

/** Every daily run of the invoicing (US-74 AC-3). */
export const invoicingRuns = pgTable(
  "invoicing_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    trigger: runTriggerEnum("trigger").notNull(),
    /** Only for a manual start. */
    startedBy: uuid("started_by").references(() => profiles.id, { onDelete: "restrict" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    outcome: runOutcomeEnum("outcome").notNull(),
    proposalsCreated: integer("proposals_created").notNull().default(0),
    /** The start date the run used (design facturatie O-8). */
    startDate: date("start_date", { mode: "string" }).notNull(),
    /** A fixed value, never data. */
    errorKind: text("error_kind"),
  },
  (table) => [
    index("invoicing_runs_started_idx").on(table.startedAt),
    // At most one run at a time.
    uniqueIndex("invoicing_runs_one_running_idx")
      .on(table.outcome)
      .where(sql`${table.outcome} = 'running'`),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();
