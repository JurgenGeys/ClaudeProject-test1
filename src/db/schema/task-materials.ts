import { sql } from "drizzle-orm";
import { check, index, integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import {
  CORRECTION_REASON_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  materialSources,
  MAX_UNIT_PRICE_CENTS,
} from "../../lib/invoicing/constants";
import { priceItems, unitEnum } from "./prices";
import { profiles } from "./profiles";
import { tasks } from "./tasks";

export const materialSourceEnum = pgEnum("material_source", materialSources);

/** 999,99 as hundredths (`MAX_QUANTITY_HUNDREDTHS`, not imported: it pulls in Zod). */
const MAX_QUANTITY = sql.raw("99999");

/**
 * The materials used on a task (design facturatie chapter 6). A line is from the price list
 * (`price_item_id`) or "ander materiaal" (`free_description`), never both. What the technician
 * filled in stays; a correction by the back office stands next to it (US-61, a later task).
 */
export const taskMaterials = pgTable(
  "task_materials",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "restrict" }),
    source: materialSourceEnum("source").notNull(),
    priceItemId: uuid("price_item_id").references(() => priceItems.id, { onDelete: "restrict" }),
    freeDescription: text("free_description"),
    /** A copy of the unit of the item, or the chosen one. */
    unit: unitEnum("unit").notNull(),
    quantityHundredths: integer("quantity_hundredths").notNull(),
    /** The price of "ander materiaal", filled in by the back office; empty means none yet. */
    freeUnitPriceCents: integer("free_unit_price_cents"),
    enteredBy: uuid("entered_by")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    // Set per row with the clock of the database: it keeps the order of one completion.
    enteredAt: timestamp("entered_at", { withTimezone: true }).notNull().defaultNow(),
    correctedQuantityHundredths: integer("corrected_quantity_hundredths"),
    removedAt: timestamp("removed_at", { withTimezone: true }),
    correctionReason: text("correction_reason"),
    correctedBy: uuid("corrected_by").references(() => profiles.id, { onDelete: "restrict" }),
    correctedAt: timestamp("corrected_at", { withTimezone: true }),
  },
  (table) => [
    index("task_materials_task_idx").on(table.taskId),
    check(
      "task_materials_item_or_description",
      sql`num_nonnulls(${table.priceItemId}, ${table.freeDescription}) = 1`,
    ),
    check(
      "task_materials_description_length",
      sql`${table.freeDescription} is null or char_length(${table.freeDescription}) between 1 and ${sql.raw(String(DESCRIPTION_MAX_LENGTH))}`,
    ),
    check("task_materials_unit_not_hour", sql`${table.unit} <> 'hour'`),
    check(
      "task_materials_quantity_range",
      sql`${table.quantityHundredths} between 1 and ${MAX_QUANTITY}`,
    ),
    check(
      "task_materials_corrected_quantity_range",
      sql`${table.correctedQuantityHundredths} is null or ${table.correctedQuantityHundredths} between 1 and ${MAX_QUANTITY}`,
    ),
    check(
      "task_materials_free_price",
      sql`${table.freeUnitPriceCents} is null or (${table.freeDescription} is not null and ${table.freeUnitPriceCents} between 0 and ${sql.raw(String(MAX_UNIT_PRICE_CENTS))})`,
    ),
    // A correction (another quantity or struck out) always has a reason, a person and a moment.
    check(
      "task_materials_correction_complete",
      sql`num_nonnulls(${table.correctionReason}, ${table.correctedBy}, ${table.correctedAt})
        = case when num_nonnulls(${table.correctedQuantityHundredths}, ${table.removedAt}) > 0 then 3 else 0 end`,
    ),
    check(
      "task_materials_correction_reason_valid",
      sql`${table.correctionReason} is null or (char_length(btrim(${table.correctionReason})) > 0 and char_length(${table.correctionReason}) <= ${sql.raw(String(CORRECTION_REASON_MAX_LENGTH))})`,
    ),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

export type TaskMaterialRow = typeof taskMaterials.$inferSelect;
