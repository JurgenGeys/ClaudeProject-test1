import { sql } from "drizzle-orm";
import {
  boolean,
  check,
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

// Relative with `.ts`: the seed script loads the schema with plain Node (see `profiles.ts`).
import {
  ARTICLE_CODE_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  MAX_UNIT_PRICE_CENTS,
  priceItemKinds,
  units,
} from "../../lib/invoicing/constants.ts";
import { profiles } from "./profiles.ts";

export const priceItemKindEnum = pgEnum("price_item_kind", priceItemKinds);
export const unitEnum = pgEnum("unit", units);

/**
 * The price list (design facturatie chapter 6): the hourly rate (`kind = 'labour'`, exactly one
 * row, made by migration 0014) and the materials. The prices are in `price_versions`. The unit
 * cannot change (trigger), so "2 stuks" on an old task never becomes "2 meter".
 */
export const priceItems = pgTable(
  "price_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: priceItemKindEnum("kind").notNull(),
    description: text("description").notNull(),
    unit: unitEnum("unit").notNull(),
    /** The code of the accounting package (US-62 AC-7). */
    articleCode: text("article_code"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    // Empty only for the labour row, which the migration makes before there is any user.
    createdBy: uuid("created_by").references(() => profiles.id, { onDelete: "restrict" }),
    // Set by a trigger on every update (`price_items_set_updated_at`, ADR-0003).
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("price_items_single_labour_idx")
      .on(table.kind)
      .where(sql`${table.kind} = 'labour'`),
    check(
      "price_items_labour_per_hour",
      sql`(${table.kind} = 'labour') = (${table.unit} = 'hour')`,
    ),
    check(
      "price_items_created_by_required",
      sql`${table.kind} = 'labour' or ${table.createdBy} is not null`,
    ),
    check(
      "price_items_description_length",
      sql`char_length(${table.description}) between 1 and ${sql.raw(String(DESCRIPTION_MAX_LENGTH))}`,
    ),
    check(
      "price_items_article_code_length",
      sql`${table.articleCode} is null or char_length(${table.articleCode}) between 1 and ${sql.raw(String(ARTICLE_CODE_MAX_LENGTH))}`,
    ),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

/**
 * Every price an item ever had, from `valid_from` on (US-62 AC-4). Append-only: a trigger refuses
 * every `UPDATE`, `DELETE` and `TRUNCATE`, so the history stays (A86). Like `audit_events` this
 * protects against mistakes in the code, not against somebody with access to the database.
 */
export const priceVersions = pgTable(
  "price_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    priceItemId: uuid("price_item_id")
      .notNull()
      .references(() => priceItems.id, { onDelete: "restrict" }),
    validFrom: date("valid_from", { mode: "string" }).notNull(),
    /** Excluding VAT. € 0,00 is a price, not a missing price. */
    unitPriceCents: integer("unit_price_cents").notNull(),
    // The clock of the database: of two versions with the same date the last one counts.
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
  },
  (table) => [
    index("price_versions_item_valid_from_idx").on(
      table.priceItemId,
      table.validFrom.desc(),
      table.createdAt.desc(),
    ),
    check(
      "price_versions_unit_price_range",
      sql`${table.unitPriceCents} between 0 and ${sql.raw(String(MAX_UNIT_PRICE_CENTS))}`,
    ),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

export type PriceItem = typeof priceItems.$inferSelect;
export type PriceVersionRow = typeof priceVersions.$inferSelect;
