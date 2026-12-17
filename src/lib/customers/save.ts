import "server-only";

import { eq } from "drizzle-orm";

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
];

/**
 * Saves the fields of a customer. Only those fields change: `created_by` and `created_at` stay,
 * `updated_at` is set by Drizzle. Tasks are not touched: a task has its own location (design
 * B6). Returns `null` when the customer does not exist, otherwise the names (never the values) of
 * the fields that this save changed, for the audit log (ADR-0007); empty when nothing changed.
 * The row is read with `FOR UPDATE` first, so the names are those of this very save when it runs
 * in a transaction.
 *
 * Nothing guards against two people editing the same customer at the same moment: the last
 * save wins (the design asks for no version check on B6).
 */
export async function updateCustomerFields(
  db: Pick<Database, "select" | "update">,
  id: string,
  data: CustomerInput,
): Promise<CustomerChangedField[] | null> {
  const [current] = await db.select().from(customers).where(eq(customers.id, id)).for("update");
  if (!current) {
    return null;
  }
  const updated = await db
    .update(customers)
    .set(data)
    .where(eq(customers.id, id))
    .returning({ id: customers.id });
  if (updated.length === 0) {
    return null;
  }
  return CUSTOMER_FIELDS.filter(([, key]) => current[key] !== data[key]).map(([name]) => name);
}
