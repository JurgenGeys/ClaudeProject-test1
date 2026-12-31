import { integer, pgTable, primaryKey, timestamp, unique, uuid } from "drizzle-orm/pg-core";

import { profiles } from "./profiles";
import { invoiceProposalVersions } from "./proposals";

/** An export file. The file itself is not stored: it is built again from the fixed versions. */
export const invoiceExports = pgTable("invoice_exports", {
  id: uuid("id").primaryKey().defaultRandom(),
  number: integer("number").notNull().unique().generatedAlwaysAsIdentity({ startWith: 1 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => profiles.id, { onDelete: "restrict" }),
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
}).enableRLS();

export const invoiceExportItems = pgTable(
  "invoice_export_items",
  {
    exportId: uuid("export_id")
      .notNull()
      .references(() => invoiceExports.id, { onDelete: "restrict" }),
    versionId: uuid("version_id")
      .notNull()
      .references(() => invoiceProposalVersions.id, { onDelete: "restrict" }),
  },
  (table) => [
    primaryKey({ columns: [table.exportId, table.versionId] }),
    // A version is in at most one file (US-71 AC-6).
    unique("invoice_export_items_version_unique").on(table.versionId),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();
