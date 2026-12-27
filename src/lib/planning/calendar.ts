import "server-only";

import { and, asc, between, count, eq, gt, gte, inArray, lt, or } from "drizzle-orm";

import { getDb, type Database } from "@/db/client";
import { customers, profiles, tasks } from "@/db/schema";
import { requireRole } from "@/lib/auth/session";
import type { TaskStatus } from "@/lib/tasks/types";
import { taskVersion } from "@/lib/tasks/version";
import { brusselsDayKey, formatTimeOfDay } from "@/lib/time/format";
import { parseCalendarParams } from "@/lib/validation/calendar";

import {
  buildCalendar,
  periodDays,
  type Calendar,
  type CalendarTask,
  type CalendarTechnician,
} from "./calendar-view";
import { queryDayStarts } from "./day-starts";
import { groupUnplanned, type Unplanned, type UnplannedTask } from "./unplanned";

/** Open tasks have no technician and cancelled ones are not planned any more (US-15 AC-4). */
const CALENDAR_STATUSES = [
  "assigned",
  "picked_up",
  "completed",
  "invoiced",
] as const satisfies readonly TaskStatus[];

/** Every technician who can have tasks: active and switched off, not the invited ones. */
export async function queryCalendarTechnicians(
  db: Pick<Database, "select">,
): Promise<CalendarTechnician[]> {
  const rows = await db
    .select({
      id: profiles.id,
      fullName: profiles.fullName,
      isActive: profiles.isActive,
      startTime: profiles.defaultStartTime,
    })
    .from(profiles)
    .where(and(eq(profiles.role, "technician"), eq(profiles.invitePending, false)));
  return rows
    .map((row) => ({ ...row, startTime: row.startTime && formatTimeOfDay(row.startTime) }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "nl-BE", { sensitivity: "base" }));
}

/** The tasks of the calendar from `from` up to and including `to`, of all technicians. */
export async function queryCalendarTasks(
  db: Pick<Database, "select">,
  from: string,
  to: string,
): Promise<CalendarTask[]> {
  const rows = await db
    .select({
      number: tasks.number,
      version: taskVersion,
      day: tasks.scheduledDate,
      startTime: tasks.startTime,
      estimatedMinutes: tasks.estimatedMinutes,
      technicianId: tasks.assigneeId,
      status: tasks.status,
      workType: tasks.workType,
      customerName: customers.name,
      city: tasks.locationCity,
    })
    .from(tasks)
    .innerJoin(customers, eq(customers.id, tasks.customerId))
    .where(
      and(between(tasks.scheduledDate, from, to), inArray(tasks.status, [...CALENDAR_STATUSES])),
    );
  return rows.map((row) => ({
    ...row,
    // Never null here: the check constraint `tasks_assignee_matches_status`.
    technicianId: row.technicianId as string,
    startTime: formatTimeOfDay(row.startTime),
  }));
}

/**
 * The open tasks of the list "Niet ingepland": those of before `today` and those of the period,
 * on planned day and start time.
 */
export async function queryUnplannedTasks(
  db: Pick<Database, "select">,
  today: string,
  from: string,
  to: string,
): Promise<UnplannedTask[]> {
  const rows = await db
    .select({
      number: tasks.number,
      version: taskVersion,
      day: tasks.scheduledDate,
      startTime: tasks.startTime,
      estimatedMinutes: tasks.estimatedMinutes,
      workType: tasks.workType,
      customerName: customers.name,
      city: tasks.locationCity,
    })
    .from(tasks)
    .innerJoin(customers, eq(customers.id, tasks.customerId))
    .where(
      and(
        eq(tasks.status, "open"),
        or(lt(tasks.scheduledDate, today), between(tasks.scheduledDate, from, to)),
      ),
    )
    .orderBy(asc(tasks.scheduledDate), asc(tasks.startTime), asc(tasks.number));
  return rows.map((row) => ({ ...row, startTime: formatTimeOfDay(row.startTime) }));
}

/** How many open tasks `queryUnplannedTasks` leaves out: from `today` on, outside the period. */
export async function countOtherOpenTasks(
  db: Pick<Database, "select">,
  today: string,
  from: string,
  to: string,
): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(tasks)
    .where(
      and(
        eq(tasks.status, "open"),
        gte(tasks.scheduledDate, today),
        or(lt(tasks.scheduledDate, from), gt(tasks.scheduledDate, to)),
      ),
    );
  return row!.total;
}

/**
 * The calendar (B8). Checks the role itself, before anything is read (ADR-0002, rule 3): it
 * holds customer names, so it is for backoffice only. Invalid search parameters are ignored.
 */
export async function getCalendar(
  searchParams: Record<string, string | string[] | undefined>,
): Promise<Calendar & { unplanned: Unplanned }> {
  await requireRole("backoffice");
  const params = parseCalendarParams(searchParams);
  const today = brusselsDayKey(new Date());
  const days = periodDays(params.view, params.date ?? today);
  const [from, to] = [days[0]!, days[days.length - 1]!];
  const db = getDb();
  const [technicians, rows, openTasks, otherOpen, dayStarts] = await Promise.all([
    queryCalendarTechnicians(db),
    queryCalendarTasks(db, from, to),
    queryUnplannedTasks(db, today, from, to),
    countOtherOpenTasks(db, today, from, to),
    queryDayStarts(db, from, to),
  ]);
  return {
    ...buildCalendar(params, today, technicians, rows, dayStarts),
    unplanned: groupUnplanned(today, openTasks, otherOpen),
  };
}
