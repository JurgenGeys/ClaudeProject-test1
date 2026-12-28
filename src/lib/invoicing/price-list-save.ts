/**
 * Writing the price list (design facturatie F1). Every function runs inside the transaction of
 * its action. A price is never changed: a new version is added (US-62 AC-4).
 */
import "server-only";

import { and, eq, ne, sql } from "drizzle-orm";

import type { Database } from "@/db/client";
import { priceItems, priceVersions } from "@/db/schema";
import type { PriceItemChangedField } from "@/lib/audit/events";
import type {
  MaterialChangeInput,
  NewMaterialInput,
  NewPriceInput,
} from "@/lib/validation/price-list";

type Tx = Pick<Database, "select" | "insert" | "update">;

/** The item, locked so that two saves of one item run one after the other. */
async function lockItem(db: Tx, id: string, version: string | null) {
  const [item] = await db
    .select({
      kind: priceItems.kind,
      description: priceItems.description,
      articleCode: priceItems.articleCode,
      isActive: priceItems.isActive,
      versionMatches: sql<boolean>`${priceItems.updatedAt} = ${version}::timestamptz`,
    })
    .from(priceItems)
    .where(eq(priceItems.id, id))
    .for("update");
  return item;
}

export async function insertMaterial(
  db: Tx,
  actorId: string,
  data: NewMaterialInput,
): Promise<string> {
  const [item] = await db
    .insert(priceItems)
    .values({
      kind: "material",
      description: data.description,
      unit: data.unit,
      articleCode: data.articleCode,
      createdBy: actorId,
    })
    .returning({ id: priceItems.id });
  await db.insert(priceVersions).values({
    priceItemId: item.id,
    validFrom: data.validFrom,
    unitPriceCents: data.price,
    createdBy: actorId,
  });
  return item.id;
}

export type SavePriceOutcome =
  | { kind: "saved"; isRate: boolean; articleCodeChanged: boolean }
  /** An hourly rate of € 0,00 that was not confirmed yet (US-62 AC-9). Nothing is saved. */
  | { kind: "confirm-zero" }
  | { kind: "not-found" }
  | { kind: "changed" };

/**
 * A new price version. The hourly rate also carries its article code, so for the rate the version
 * of the item must still be the one the page was opened with.
 */
export async function insertPriceVersion(
  db: Tx,
  actorId: string,
  id: string,
  data: NewPriceInput,
  form: { version: string | null; zeroConfirmed: boolean },
): Promise<SavePriceOutcome> {
  const item = await lockItem(db, id, form.version);
  if (!item) {
    return { kind: "not-found" };
  }
  const isRate = item.kind === "labour";
  if (isRate ? !item.versionMatches : !item.isActive) {
    return { kind: "changed" };
  }
  if (isRate && data.price === 0 && !form.zeroConfirmed) {
    return { kind: "confirm-zero" };
  }
  const articleCodeChanged = isRate && item.articleCode !== data.articleCode;
  if (articleCodeChanged) {
    await db.update(priceItems).set({ articleCode: data.articleCode }).where(eq(priceItems.id, id));
  }
  await db.insert(priceVersions).values({
    priceItemId: id,
    validFrom: data.validFrom,
    unitPriceCents: data.price,
    createdBy: actorId,
  });
  return { kind: "saved", isRate, articleCodeChanged };
}

export type UpdateMaterialOutcome =
  | { kind: "updated"; changedFields: PriceItemChangedField[] }
  | { kind: "not-found" }
  | { kind: "changed" };

/** Description and article code of an active material; the unit cannot change. */
export async function updateMaterialFields(
  db: Tx,
  id: string,
  version: string,
  data: MaterialChangeInput,
): Promise<UpdateMaterialOutcome> {
  const item = await lockItem(db, id, version);
  if (!item || item.kind !== "material") {
    return { kind: "not-found" };
  }
  if (!item.versionMatches || !item.isActive) {
    return { kind: "changed" };
  }
  await db.update(priceItems).set(data).where(eq(priceItems.id, id));
  const changedFields: PriceItemChangedField[] = [];
  if (item.description !== data.description) changedFields.push("description");
  if (item.articleCode !== data.articleCode) changedFields.push("article_code");
  return { kind: "updated", changedFields };
}

/**
 * Switches a material off or on again (P-F2); never the hourly rate. `false` when there is no
 * such material in the other state.
 */
export async function setMaterialActive(db: Tx, id: string, isActive: boolean): Promise<boolean> {
  const updated = await db
    .update(priceItems)
    .set({ isActive })
    .where(
      and(
        eq(priceItems.id, id),
        eq(priceItems.kind, "material"),
        ne(priceItems.isActive, isActive),
      ),
    )
    .returning({ id: priceItems.id });
  return updated.length > 0;
}
