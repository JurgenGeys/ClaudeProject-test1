import "server-only";

import { and, asc, eq, inArray, sql } from "drizzle-orm";

import { getDb, type Database } from "@/db/client";
import { profiles } from "@/db/schema";
import { requireRole } from "@/lib/auth/session";
import { formatTimeOfDay } from "@/lib/time/format";
import type { StartTimeChange } from "@/lib/validation/start-times-form";

/** One line of the table "Startuur per technieker" (B9). */
export type TechnicianStartTime = {
  id: string;
  fullName: string;
  /** Invited and no password chosen yet. */
  invited: boolean;
  /** `HH:MM`, or `null` when not set. */
  startTime: string | null;
};

const activeTechnician = and(eq(profiles.role, "technician"), eq(profiles.isActive, true));

/** The query behind `listTechnicianStartTimes`. Exported for the database test. */
export async function queryTechnicianStartTimes(
  db: Pick<Database, "select">,
): Promise<TechnicianStartTime[]> {
  const rows = await db
    .select({
      id: profiles.id,
      fullName: profiles.fullName,
      invited: profiles.invitePending,
      startTime: profiles.defaultStartTime,
    })
    .from(profiles)
    .where(activeTechnician)
    .orderBy(asc(profiles.id));
  return rows
    .map((row) => ({ ...row, startTime: row.startTime && formatTimeOfDay(row.startTime) }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "nl-BE", { sensitivity: "base" }));
}

/** The active technicians (also the invited ones) with their start time. Backoffice only. */
export async function listTechnicianStartTimes(): Promise<TechnicianStartTime[]> {
  await requireRole("backoffice");
  return queryTechnicianStartTimes(getDb());
}

/**
 * Saves changed default start times. `profiles` has no version column, so the version of a start
 * time is its old value: a technician is only updated when `default_start_time` still is what the
 * page showed. All or nothing: when one technician changed in the meantime (or is no longer an
 * active technician), nothing is written and the result is `false`. Must run in a transaction.
 * The rows are locked in the order of their id, so two saves cannot deadlock.
 */
export async function updateStartTimes(
  db: Pick<Database, "select" | "update">,
  changes: StartTimeChange[],
): Promise<boolean> {
  if (changes.length === 0) {
    return true;
  }
  const locked = await db
    .select({ id: profiles.id, startTime: profiles.defaultStartTime })
    .from(profiles)
    .where(
      and(
        activeTechnician,
        inArray(
          profiles.id,
          changes.map((change) => change.technicianId),
        ),
      ),
    )
    .orderBy(asc(profiles.id))
    .for("update");
  const current = new Map(
    locked.map((row) => [row.id, row.startTime && formatTimeOfDay(row.startTime)]),
  );
  if (changes.some((change) => current.get(change.technicianId) !== change.previous)) {
    return false;
  }
  for (const change of changes) {
    // The condition on the old value repeats the check above: it holds under the lock.
    await db
      .update(profiles)
      .set({ defaultStartTime: change.startTime })
      .where(
        and(
          eq(profiles.id, change.technicianId),
          sql`${profiles.defaultStartTime} is not distinct from ${change.previous}::time`,
        ),
      );
  }
  return true;
}
