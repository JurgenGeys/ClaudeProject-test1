import "server-only";

import { eq, sql } from "drizzle-orm";

import { getDb, type Database } from "@/db/client";
import { depot } from "@/db/schema";
import type { DepotChangedField } from "@/lib/audit/events";
import { requireRole } from "@/lib/auth/session";
import type { DepotInput } from "@/lib/validation/depot";

/** There is exactly one depot: the row with this id (check constraint `depot_single_row`). */
const DEPOT_ID = 1;

/**
 * `depot.updated_at` as the version of the depot, in the same format as `customerVersion`:
 * `2026-11-25T18:44:00.123456Z`. The database trigger sets it on every update (ADR-0003).
 */
const depotVersion = sql<string>`to_char(${depot.updatedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

export type DepotSettings = DepotInput & { version: string };

/** The query behind `getDepot`; `null` when no depot is set yet. Exported for the database test. */
export async function queryDepot(db: Pick<Database, "select">): Promise<DepotSettings | null> {
  const [row] = await db
    .select({
      street: depot.street,
      postalCode: depot.postalCode,
      city: depot.city,
      version: depotVersion,
    })
    .from(depot)
    .where(eq(depot.id, DEPOT_ID));
  return row ?? null;
}

/** The depot for B9. Backoffice only, like every read function: the street can be a home address. */
export async function getDepot(): Promise<DepotSettings | null> {
  await requireRole("backoffice");
  return queryDepot(getDb());
}

const DEPOT_FIELDS: [DepotChangedField, keyof DepotInput][] = [
  ["street", "street"],
  ["postal_code", "postalCode"],
  ["city", "city"],
];

export type SaveDepotOutcome =
  /** Saved; the names (never the values) of the fields that this save changed. */
  | { kind: "saved"; changedFields: DepotChangedField[] }
  /** Somebody else saved the depot after this form was opened. Nothing is saved. */
  | { kind: "changed" };

/**
 * Saves the address of the depot. Must run in a transaction, which the caller commits.
 * `version` is `null` when the page showed no depot: then the row may only be inserted, so a
 * depot that a colleague set in the meantime is not overwritten. Otherwise the row is locked
 * and only updated when its version is still the one the form was opened with.
 */
export async function saveDepotFields(
  db: Pick<Database, "select" | "insert" | "update">,
  actorId: string,
  version: string | null,
  data: DepotInput,
): Promise<SaveDepotOutcome> {
  if (version === null) {
    const inserted = await db
      .insert(depot)
      .values({ id: DEPOT_ID, ...data, updatedBy: actorId })
      .onConflictDoNothing()
      .returning({ id: depot.id });
    return inserted.length === 0
      ? { kind: "changed" }
      : { kind: "saved", changedFields: DEPOT_FIELDS.map(([name]) => name) };
  }

  const [current] = await db
    .select({
      street: depot.street,
      postalCode: depot.postalCode,
      city: depot.city,
      versionMatches: sql<boolean>`${depot.updatedAt} = ${version}::timestamptz`,
    })
    .from(depot)
    .where(eq(depot.id, DEPOT_ID))
    .for("update");
  if (!current?.versionMatches) {
    return { kind: "changed" };
  }
  await db
    .update(depot)
    .set({ ...data, updatedBy: actorId })
    .where(eq(depot.id, DEPOT_ID));
  return {
    kind: "saved",
    changedFields: DEPOT_FIELDS.filter(([, key]) => current[key] !== data[key]).map(
      ([name]) => name,
    ),
  };
}
