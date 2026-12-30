import "server-only";

import { and, eq, sql } from "drizzle-orm";

import type { Database } from "@/db/client";
import { customers } from "@/db/schema";
import type { CustomerChangedField } from "@/lib/audit/events";
import type { CustomerInput } from "@/lib/validation/customer";

/** Saves a new customer (`created_by` = the actor) and returns its id. */
export async function insertCustomer(
  db: Pick<Database, "insert">,
  actorId: string,
  data: CustomerInput,
): Promise<string> {
  const [created] = await db
    .insert(customers)
    .values({ ...data, createdBy: actorId })
    .returning({ id: customers.id });
  return created.id;
}

/** The customer fields as the audit log names them (`changed_fields`: names only, never values). */
const CUSTOMER_FIELDS: [CustomerChangedField, keyof CustomerInput][] = [
  ["name", "name"],
  ["street", "street"],
  ["postal_code", "postalCode"],
  ["city", "city"],
  ["phone", "phone"],
  ["email", "email"],
  ["notes", "notes"],
  ["customer_kind", "customerKind"],
  ["enterprise_number", "enterpriseNumber"],
  ["billing_street", "billingStreet"],
  ["billing_postal_code", "billingPostalCode"],
  ["billing_city", "billingCity"],
  ["package_customer_number", "packageCustomerNumber"],
];

/** What `updateCustomerFields` did, or why it did not save. */
export type UpdateCustomerOutcome =
  /** Saved; the names (never the values) of the fields that this save changed, empty when nothing changed. */
  | { kind: "updated"; changedFields: CustomerChangedField[] }
  | { kind: "not-found" }
  /** Somebody else saved the customer after this form was opened (lost update). Nothing is saved. */
  | { kind: "changed" };

/**
 * Saves the fields of a customer (design B6). Only those fields change: `created_by` and
 * `created_at` stay, `updated_at` is set by the database trigger (ADR-0003). Tasks are not
 * touched: a task has its own location. Must run in a transaction, which the caller commits:
 * 1. the row is read with `FOR UPDATE`, so a second save of the same customer waits until this
 *    transaction ends and then sees the result; it also makes the names of the changed fields
 *    those of this very save;
 * 2. **version check against lost updates**: the form carries the `updated_at` it was opened
 *    with (`customerVersion`). When the customer has another `updated_at` now, someone else saved
 *    in the meantime and nothing is saved ("Deze klant is intussen gewijzigd"). The comparison
 *    is done by the database on the full microsecond value, not on a rounded JavaScript date.
 *    The trigger of ADR-0003 sets `updated_at` on every update, whoever writes, so no writer
 *    can forget it;
 * 3. a conditional update (`WHERE id AND updated_at = version`).
 */
export async function updateCustomerFields(
  db: Pick<Database, "select" | "update">,
  id: string,
  version: string,
  data: CustomerInput,
): Promise<UpdateCustomerOutcome> {
  const [current] = await db
    .select({
      name: customers.name,
      street: customers.street,
      postalCode: customers.postalCode,
      city: customers.city,
      phone: customers.phone,
      email: customers.email,
      notes: customers.notes,
      customerKind: customers.customerKind,
      enterpriseNumber: customers.enterpriseNumber,
      billingStreet: customers.billingStreet,
      billingPostalCode: customers.billingPostalCode,
      billingCity: customers.billingCity,
      packageCustomerNumber: customers.packageCustomerNumber,
      versionMatches: sql<boolean>`${customers.updatedAt} = ${version}::timestamptz`,
    })
    .from(customers)
    .where(eq(customers.id, id))
    .for("update");
  if (!current) {
    return { kind: "not-found" };
  }
  if (!current.versionMatches) {
    return { kind: "changed" };
  }
  const updated = await db
    .update(customers)
    .set(data)
    .where(and(eq(customers.id, id), sql`${customers.updatedAt} = ${version}::timestamptz`))
    .returning({ id: customers.id });
  if (updated.length === 0) {
    // Not possible under the lock. Throwing rolls the transaction back.
    throw new Error("updateCustomer: the locked customer was not updated");
  }
  return {
    kind: "updated",
    changedFields: CUSTOMER_FIELDS.filter(([, key]) => current[key] !== data[key]).map(
      ([name]) => name,
    ),
  };
}
