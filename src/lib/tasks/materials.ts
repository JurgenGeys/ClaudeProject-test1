/**
 * The materials of a task as the technician sees and saves them (design facturatie T2, T3). Nothing
 * here reads a price: every query names its columns, and none of them is an amount (A72).
 */
import "server-only";

import { and, asc, eq, ilike, inArray, sql } from "drizzle-orm";

import { getDb, type Database } from "@/db/client";
import { priceItems, taskMaterials, tasks } from "@/db/schema";
import { requireRole } from "@/lib/auth/session";
import { escapeLike } from "@/lib/customers/search";
import type { Unit } from "@/lib/invoicing/constants";
import type { MaterialInput } from "@/lib/validation/materials";

import { MATERIAL_SEARCH_MIN_LENGTH } from "./limits";

/** One row of the search of T3. */
export type MaterialChoice = { id: string; description: string; unit: Unit };

/** One line of a finished task, as the technician reads it. */
export type TaskMaterialLine = {
  id: string;
  description: string;
  unit: Unit;
  quantityHundredths: number;
};

/** The most materials a search shows (decided by Jurgen, #409). */
export const MATERIAL_SEARCH_LIMIT = 20;

/** The first matches, and whether the search has more than those. */
export type MaterialMatches = { materials: MaterialChoice[]; hasMore: boolean };

/** Active materials whose description contains the text; nothing for fewer than 2 characters. */
export async function queryMaterialsForCompletion(
  db: Pick<Database, "select">,
  text: string,
): Promise<MaterialMatches> {
  const term = text.trim();
  if (term.length < MATERIAL_SEARCH_MIN_LENGTH) {
    return { materials: [], hasMore: false };
  }
  const found = await db
    .select({ id: priceItems.id, description: priceItems.description, unit: priceItems.unit })
    .from(priceItems)
    .where(
      and(
        eq(priceItems.kind, "material"),
        eq(priceItems.isActive, true),
        ilike(priceItems.description, `%${escapeLike(term)}%`),
      ),
    )
    .orderBy(asc(sql`lower(${priceItems.description})`), asc(priceItems.id))
    // One more than is shown, to know whether there is more.
    .limit(MATERIAL_SEARCH_LIMIT + 1);
  return {
    materials: found.slice(0, MATERIAL_SEARCH_LIMIT),
    hasMore: found.length > MATERIAL_SEARCH_LIMIT,
  };
}

const lineDescription = sql<string>`coalesce(${priceItems.description}, ${taskMaterials.freeDescription})`;

/**
 * The materials the technician filled in on his own task, in the order he added them. What the
 * office changes afterwards (US-61) is not part of his report.
 */
export async function queryTaskMaterials(
  db: Pick<Database, "select">,
  number: number,
  assigneeId: string,
): Promise<TaskMaterialLine[]> {
  return db
    .select({
      id: taskMaterials.id,
      description: lineDescription,
      unit: taskMaterials.unit,
      quantityHundredths: taskMaterials.quantityHundredths,
    })
    .from(taskMaterials)
    .innerJoin(tasks, eq(tasks.id, taskMaterials.taskId))
    .leftJoin(priceItems, eq(priceItems.id, taskMaterials.priceItemId))
    .where(
      and(
        eq(tasks.number, number),
        eq(tasks.assigneeId, assigneeId),
        eq(taskMaterials.source, "technician"),
      ),
    )
    .orderBy(asc(taskMaterials.enteredAt), asc(taskMaterials.id));
}

/** `queryTaskMaterials` for the signed-in technician; the role is checked before anything is read. */
export async function getMyTaskMaterials(number: number): Promise<TaskMaterialLine[]> {
  const user = await requireRole("technician");
  return queryTaskMaterials(getDb(), number, user.id);
}

type LockedMaterials =
  | { kind: "ok"; units: Map<string, Unit> }
  /** An id that is no material: not from this page. */
  | { kind: "unknown" }
  /** Switched off by the office meanwhile. */
  | { kind: "unavailable"; description: string };

/**
 * Reads the chosen materials with `FOR SHARE`, so the office cannot switch one off between this
 * check and the end of the transaction. Locked in the order of their ids (no deadlock).
 */
export async function lockActiveMaterials(
  tx: Pick<Database, "select">,
  materials: readonly MaterialInput[],
): Promise<LockedMaterials> {
  const ids = materials.flatMap((line) => ("priceItemId" in line ? [line.priceItemId] : []));
  if (ids.length === 0) {
    return { kind: "ok", units: new Map() };
  }
  const rows = await tx
    .select({
      id: priceItems.id,
      description: priceItems.description,
      unit: priceItems.unit,
      isActive: priceItems.isActive,
    })
    .from(priceItems)
    .where(and(inArray(priceItems.id, ids), eq(priceItems.kind, "material")))
    .orderBy(asc(priceItems.id))
    .for("share");
  if (rows.length !== ids.length) {
    return { kind: "unknown" };
  }
  const inactive = rows.find((row) => !row.isActive);
  if (inactive) {
    return { kind: "unavailable", description: inactive.description };
  }
  return { kind: "ok", units: new Map(rows.map((row) => [row.id, row.unit])) };
}

/** Saves the lines of one completion; `units` comes from `lockActiveMaterials`. */
export async function insertTaskMaterials(
  tx: Pick<Database, "insert">,
  completion: { taskId: string; enteredBy: string },
  materials: readonly MaterialInput[],
  units: ReadonlyMap<string, Unit>,
): Promise<void> {
  if (materials.length === 0) {
    return;
  }
  await tx.insert(taskMaterials).values(
    materials.map((line) => ({
      ...completion,
      source: "technician" as const,
      ...("priceItemId" in line
        ? { priceItemId: line.priceItemId, unit: units.get(line.priceItemId)! }
        : { freeDescription: line.description, unit: line.unit }),
      quantityHundredths: line.quantityHundredths,
      enteredAt: sql`clock_timestamp()`,
    })),
  );
}

/** What makes two lines the same report: the material and the quantity. */
function lineKey(line: MaterialInput): string {
  const material = "priceItemId" in line ? [line.priceItemId] : [line.description, line.unit];
  return JSON.stringify([...material, line.quantityHundredths]);
}

/** Whether a completed task holds exactly these materials (a repeated "Taak afmelden"). */
export async function hasSameMaterials(
  tx: Pick<Database, "select">,
  taskId: string,
  materials: readonly MaterialInput[],
): Promise<boolean> {
  const saved = await tx
    .select({
      priceItemId: taskMaterials.priceItemId,
      description: taskMaterials.freeDescription,
      unit: taskMaterials.unit,
      quantityHundredths: taskMaterials.quantityHundredths,
    })
    .from(taskMaterials)
    .where(and(eq(taskMaterials.taskId, taskId), eq(taskMaterials.source, "technician")));
  const savedKeys = saved.map((row) =>
    lineKey(
      (row.priceItemId
        ? { priceItemId: row.priceItemId, quantityHundredths: row.quantityHundredths }
        : {
            description: row.description,
            unit: row.unit,
            quantityHundredths: row.quantityHundredths,
          }) as MaterialInput,
    ),
  );
  const sorted = (keys: string[]) => keys.sort((a, b) => a.localeCompare(b)).join();
  return sorted(savedKeys) === sorted(materials.map(lineKey));
}
