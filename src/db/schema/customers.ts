import { sql } from "drizzle-orm";
import { check, index, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { CUSTOMER_KINDS, PACKAGE_CUSTOMER_NUMBER_MAX_LENGTH } from "@/lib/customers/kinds";

import { profiles } from "./profiles";

export const customerKind = pgEnum("customer_kind", CUSTOMER_KINDS);

/**
 * Customers of the client (design chapter 5). Everything except the name is optional: a
 * customer can be created quickly from the task form. Nothing is ever deleted in the first
 * version, so every foreign key to this table is `ON DELETE RESTRICT`.
 */
export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    street: text("street"),
    postalCode: text("postal_code"),
    city: text("city"),
    phone: text("phone"),
    email: text("email"),
    notes: text("notes"),
    // What the invoicing needs (US-65, design facturatie B6); all optional.
    customerKind: customerKind("customer_kind"),
    /** 10 digits, only for a business. */
    enterpriseNumber: text("enterprise_number"),
    // Only when it differs from the address above: all three or none.
    billingStreet: text("billing_street"),
    billingPostalCode: text("billing_postal_code"),
    billingCity: text("billing_city"),
    /** The number of the customer in the accounting package. */
    packageCustomerNumber: text("package_customer_number"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    // `updated_at` is also the version of the customer: the edit form (B6) carries it and
    // `updateCustomer` refuses to save when it changed. A database trigger (`customers_set_updated_at`,
    // migration 0010, ADR-0003) sets it on every update, whoever writes (Drizzle, raw SQL), so no
    // writer can forget it. `$onUpdate` stays as the Drizzle default; the trigger has the last word.
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    // Customer search by name (B2, B5), case insensitive.
    index("customers_lower_name_idx").on(sql`lower(${table.name})`),
    // `is not distinct from`: without a kind, `= 'business'` is null and a check would pass.
    check(
      "customers_enterprise_number_valid",
      sql`${table.enterpriseNumber} is null or (${table.customerKind} is not distinct from 'business' and ${table.enterpriseNumber} ~ '^[01][0-9]{9}$')`,
    ),
    check(
      "customers_billing_address_complete",
      sql`num_nulls(${table.billingStreet}, ${table.billingPostalCode}, ${table.billingCity}) in (0, 3)`,
    ),
    check("customers_billing_postal_code_valid", sql`${table.billingPostalCode} ~ '^[0-9]{4}$'`),
    check(
      "customers_package_customer_number_length",
      sql`char_length(${table.packageCustomerNumber}) <= ${sql.raw(String(PACKAGE_CUSTOMER_NUMBER_MAX_LENGTH))}`,
    ),
  ],
  // Row Level Security without policies: the public Supabase API can do nothing with this table.
).enableRLS();

export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;
