import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

import {
  ARTICLE_CODE_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  lineKinds,
  MAX_LINES_PER_VERSION,
  MAX_UNIT_PRICE_CENTS,
  PACKAGE_NUMBER_MAX_LENGTH,
  priceSources,
  PROPOSAL_REASON_MAX_LENGTH,
  proposalEvents,
  proposalStatuses,
} from "../../lib/invoicing/constants";
import { customerKind, customers } from "./customers";
import { priceItems, unitEnum } from "./prices";
import { profiles } from "./profiles";
import { taskMaterials } from "./task-materials";
import { tasks } from "./tasks";

export const proposalStatusEnum = pgEnum("proposal_status", proposalStatuses);
export const proposalEventEnum = pgEnum("proposal_event", proposalEvents);
export const lineKindEnum = pgEnum("line_kind", lineKinds);
export const priceSourceEnum = pgEnum("price_source", priceSources);

/** `column` is empty or at most `max` characters. */
function atMost(column: AnyPgColumn, max: number) {
  return sql`${column} is null or char_length(${column}) <= ${sql.raw(String(max))}`;
}

/** 999,99 as hundredths, as in `task-materials.ts`. */
const MAX_QUANTITY = sql.raw("99999");

/**
 * An invoice proposal (design facturatie chapter 6). Its lines are in its versions, its history in
 * `invoice_proposal_events`. Nothing is removed: "verwijderen" is the status `deleted` (US-74 AC-1),
 * and the history is kept for 7 years (A86). The clean-up of the audit log does not touch it.
 */
export const invoiceProposals = pgTable(
  "invoice_proposals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** "V-1001"; never reused, gaps are no problem (the package numbers the invoices). */
    number: integer("number").notNull().unique().generatedAlwaysAsIdentity({ startWith: 1001 }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    status: proposalStatusEnum("status").notNull(),
    currentVersion: integer("current_version").notNull().default(1),
    invoiceNumber: text("invoice_number"),
    creditNoteNumber: text("credit_note_number"),
    closingReason: text("closing_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    // Set by a trigger on every update (`invoice_proposals_set_updated_at`, ADR-0003).
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    /** Empty means the daily run. */
    updatedBy: uuid("updated_by").references(() => profiles.id, { onDelete: "restrict" }),
  },
  (table) => [
    index("invoice_proposals_status_created_idx").on(table.status, table.createdAt),
    index("invoice_proposals_customer_idx").on(table.customerId),
    check("invoice_proposals_current_version_positive", sql`${table.currentVersion} >= 1`),
    check(
      "invoice_proposals_invoice_number_length",
      atMost(table.invoiceNumber, PACKAGE_NUMBER_MAX_LENGTH),
    ),
    check(
      "invoice_proposals_credit_note_number_length",
      atMost(table.creditNoteNumber, PACKAGE_NUMBER_MAX_LENGTH),
    ),
    check(
      "invoice_proposals_closing_reason_length",
      atMost(table.closingReason, PROPOSAL_REASON_MAX_LENGTH),
    ),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

/**
 * The tasks of a proposal. `counts` follows the status of the proposal (triggers of migration
 * 0017), and the partial unique index allows one counting proposal per task (US-14 AC-6).
 */
export const invoiceProposalTasks = pgTable(
  "invoice_proposal_tasks",
  {
    proposalId: uuid("proposal_id")
      .notNull()
      .references(() => invoiceProposals.id, { onDelete: "restrict" }),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "restrict" }),
    counts: boolean("counts").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.proposalId, table.taskId] }),
    index("invoice_proposal_tasks_task_idx").on(table.taskId),
    uniqueIndex("invoice_proposal_tasks_counting_task_idx")
      .on(table.taskId)
      .where(sql`${table.counts}`),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

/**
 * One version of a proposal. From `approved_at` on, a trigger refuses every change to the version
 * and its lines; only "terug naar concept" of a version that is in no export file is allowed.
 * Amounts are `bigint`: a sum of lines does not fit in an `integer`.
 */
export const invoiceProposalVersions = pgTable(
  "invoice_proposal_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    proposalId: uuid("proposal_id")
      .notNull()
      .references(() => invoiceProposals.id, { onDelete: "restrict" }),
    version: integer("version").notNull(),
    subtotalCents: bigint("subtotal_cents", { mode: "number" }),
    vatCents: bigint("vat_cents", { mode: "number" }),
    totalCents: bigint("total_cents", { mode: "number" }),
    vatRateBasisPoints: integer("vat_rate_basis_points").notNull(),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    approvedBy: uuid("approved_by").references(() => profiles.id, { onDelete: "restrict" }),
    // The billing data of the customer, copied at approval (A80).
    billingName: text("billing_name"),
    billingKind: customerKind("billing_kind"),
    billingEnterpriseNumber: text("billing_enterprise_number"),
    billingStreet: text("billing_street"),
    billingPostalCode: text("billing_postal_code"),
    billingCity: text("billing_city"),
    billingPackageCustomerNumber: text("billing_package_customer_number"),
  },
  (table) => [
    unique("invoice_proposal_versions_proposal_version_unique").on(table.proposalId, table.version),
    check("invoice_proposal_versions_version_positive", sql`${table.version} >= 1`),
    // Empty only as long as a line has no price: then there is no total at all.
    check(
      "invoice_proposal_versions_totals_complete",
      sql`num_nonnulls(${table.subtotalCents}, ${table.vatCents}, ${table.totalCents}) in (0, 3)`,
    ),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

export const invoiceLines = pgTable(
  "invoice_lines",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    versionId: uuid("version_id")
      .notNull()
      .references(() => invoiceProposalVersions.id, { onDelete: "restrict" }),
    position: integer("position").notNull(),
    kind: lineKindEnum("kind").notNull(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "restrict" }),
    taskMaterialId: uuid("task_material_id").references(() => taskMaterials.id, {
      onDelete: "restrict",
    }),
    priceItemId: uuid("price_item_id").references(() => priceItems.id, { onDelete: "restrict" }),
    description: text("description").notNull(),
    quantityHundredths: integer("quantity_hundredths").notNull(),
    unit: unitEnum("unit").notNull(),
    /** Empty is "no price yet", which is not the same as € 0,00. */
    unitPriceCents: integer("unit_price_cents"),
    priceSource: priceSourceEnum("price_source").notNull(),
    articleCode: text("article_code"),
    lineAmountCents: bigint("line_amount_cents", { mode: "number" }),
    isRemoved: boolean("is_removed").notNull().default(false),
  },
  (table) => [
    // With the check on `position` this is the maximum number of lines of a version.
    unique("invoice_lines_version_position_unique").on(table.versionId, table.position),
    check(
      "invoice_lines_position_range",
      sql`${table.position} between 1 and ${sql.raw(String(MAX_LINES_PER_VERSION))}`,
    ),
    check(
      "invoice_lines_description_length",
      sql`char_length(${table.description}) between 1 and ${sql.raw(String(DESCRIPTION_MAX_LENGTH))}`,
    ),
    check(
      "invoice_lines_quantity_range",
      sql`${table.quantityHundredths} between 1 and ${MAX_QUANTITY}`,
    ),
    check(
      "invoice_lines_unit_price_range",
      sql`${table.unitPriceCents} is null or ${table.unitPriceCents} between 0 and ${sql.raw(String(MAX_UNIT_PRICE_CENTS))}`,
    ),
    check("invoice_lines_article_code_length", atMost(table.articleCode, ARTICLE_CODE_MAX_LENGTH)),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

/** The history of a proposal (US-74 AC-1). Append-only, like `price_versions`. */
export const invoiceProposalEvents = pgTable(
  "invoice_proposal_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    proposalId: uuid("proposal_id")
      .notNull()
      .references(() => invoiceProposals.id, { onDelete: "restrict" }),
    version: integer("version").notNull(),
    action: proposalEventEnum("action").notNull(),
    /** Empty means the daily run. */
    actorId: uuid("actor_id").references(() => profiles.id, { onDelete: "restrict" }),
    // The clock of the database.
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    reason: text("reason"),
    exportNumber: integer("export_number"),
    invoiceNumber: text("invoice_number"),
  },
  (table) => [
    index("invoice_proposal_events_proposal_occurred_idx").on(table.proposalId, table.occurredAt),
    check(
      "invoice_proposal_events_reason_length",
      atMost(table.reason, PROPOSAL_REASON_MAX_LENGTH),
    ),
    check(
      "invoice_proposal_events_invoice_number_length",
      atMost(table.invoiceNumber, PACKAGE_NUMBER_MAX_LENGTH),
    ),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

export type InvoiceProposalRow = typeof invoiceProposals.$inferSelect;
export type InvoiceProposalVersionRow = typeof invoiceProposalVersions.$inferSelect;
export type InvoiceLineRow = typeof invoiceLines.$inferSelect;
