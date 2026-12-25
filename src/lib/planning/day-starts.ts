import "server-only";

import { and, asc, between, eq, gte } from "drizzle-orm";

import type { Database } from "@/db/client";
import { profiles, technicianDayStarts } from "@/db/schema";
import { formatTimeOfDay } from "@/lib/time/format";

import { activeTechnician } from "./start-times";

/** A start time that differs from the technician's default on one day (US-27). */
export type DayStart = {
  technicianId: string;
  /** `2026-11-26`. */
  day: string;
  /** `HH:MM`. */
  startTime: string;
};

async function queryDayStartsWhere(
  db: Pick<Database, "select">,
  days: ReturnType<typeof between>,
): Promise<DayStart[]> {
  const rows = await db
    .select({
      technicianId: technicianDayStarts.technicianId,
      day: technicianDayStarts.day,
      startTime: technicianDayStarts.startTime,
    })
    .from(technicianDayStarts)
    .where(days)
    .orderBy(asc(technicianDayStarts.day));
  return rows.map((row) => ({ ...row, startTime: formatTimeOfDay(row.startTime) }));
}

/** The deviations of all technicians from `from` up to and including `to`. */
export function queryDayStarts(
  db: Pick<Database, "select">,
  from: string,
  to: string,
): Promise<DayStart[]> {
  return queryDayStartsWhere(db, between(technicianDayStarts.day, from, to));
}

/** The deviations of all technicians from `from` on, the earliest day first. */
export function queryDayStartsFrom(
  db: Pick<Database, "select">,
  from: string,
): Promise<DayStart[]> {
  return queryDayStartsWhere(db, gte(technicianDayStarts.day, from));
}

export type DayStartChange = {
  technicianId: string;
  day: string;
  /** `HH:MM`, or `null` for the default start time. */
  startTime: string | null;
};

export type DayStartOutcome =
  /** Not (or no longer) an active technician: nothing is written. */
  | { kind: "unavailable" }
  | {
      kind: "saved";
      fullName: string;
      /** `HH:MM`, or `null` when not set. */
      defaultStartTime: string | null;
      /** False when there was no deviation to remove. */
      changed: boolean;
    };

/**
 * Sets or removes the start time of one day. A day that gets the default start time has no
 * deviation: "back to the default" removes the row. Must run in a transaction; the profile is
 * locked (`FOR SHARE`), so the technician stays active until the commit.
 */
export async function changeDayStart(
  db: Pick<Database, "select" | "insert" | "delete">,
  actorId: string,
  { technicianId, day, startTime }: DayStartChange,
): Promise<DayStartOutcome> {
  const [technician] = await db
    .select({ fullName: profiles.fullName, startTime: profiles.defaultStartTime })
    .from(profiles)
    .where(and(activeTechnician, eq(profiles.id, technicianId)))
    .for("share");
  if (!technician) {
    return { kind: "unavailable" };
  }
  const defaultStartTime = technician.startTime && formatTimeOfDay(technician.startTime);
  const saved = { kind: "saved" as const, fullName: technician.fullName, defaultStartTime };
  if (startTime === null || startTime === defaultStartTime) {
    const removed = await db
      .delete(technicianDayStarts)
      .where(
        and(eq(technicianDayStarts.technicianId, technicianId), eq(technicianDayStarts.day, day)),
      )
      .returning({ day: technicianDayStarts.day });
    return { ...saved, changed: removed.length > 0 };
  }
  await db
    .insert(technicianDayStarts)
    .values({ technicianId, day, startTime, updatedBy: actorId })
    .onConflictDoUpdate({
      target: [technicianDayStarts.technicianId, technicianDayStarts.day],
      set: { startTime, updatedBy: actorId, updatedAt: new Date() },
    });
  return { ...saved, changed: true };
}
