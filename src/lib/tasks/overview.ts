import "server-only";

import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  lte,
  notInArray,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { getDb, type Database } from "@/db/client";
import { customers, profiles, taskCompletions, tasks } from "@/db/schema";
import { requireRole } from "@/lib/auth/session";
import {
  activeStatuses,
  isPeriodReversed,
  limitOverview,
  PAGE_SIZE,
  parseTaskOverviewParams,
  type TaskOverviewFilters,
} from "@/lib/validation/task-overview";

import { completedBetween } from "./completion-period";
import { countsPerTab, type TabCounts } from "./overview-counts";
import { taskStatuses, type TaskStatus, type WorkType } from "./types";
import { taskVersion } from "./version";

/** One line of the task overview (design B1). */
export type TaskOverviewRow = {
  id: string;
  number: number;
  /**
   * `updated_at` as a version (`2026-11-25T18:44:00.123456Z`). The selection for "Markeer als
   * gefactureerd" sends it back, so a task that changed meanwhile is not marked blindly.
   */
  version: string;
  /** Planned day as `2026-11-24` and start time as `14:00:00` (Belgian wall clock, A22). */
  scheduledDate: string;
  startTime: string;
  customerName: string;
  /** City of the place of work (the task's own location, which may differ from the customer's). */
  city: string;
  workType: WorkType;
  instructions: string;
  status: TaskStatus;
  /** `null` for a task that is not assigned (Open, or a cancelled one that never was). */
  technicianName: string | null;
  /** Since when the task is picked up; `null` before Opgepikt. */
  pickedUpAt: Date | null;
  /** When the technician completed it (`task_completions.completed_at`); `null` before Afgewerkt. */
  completedAt: Date | null;
  /** The hours that count (the correction if there is one); `null` before Afgewerkt. */
  minutes: number | null;
  corrected: boolean;
};

/** A technician in the filter list. Switched-off technicians stay in it: their tasks remain. */
export type FilterTechnician = { id: string; fullName: string; isActive: boolean };

export type TaskOverview = {
  /** The filters that were applied: invalid or unknown values are already removed. */
  filters: TaskOverviewFilters;
  technicians: FilterTechnician[];
  counts: TabCounts;
  rows: TaskOverviewRow[];
  /** The page that is shown (from 1) and the number of pages of the current tab. */
  page: number;
  pageCount: number;
  /** The list holds more tasks than the overview shows (`MAX_OVERVIEW_ROWS`): the rest is cut off, and the page says so. */
  truncated: boolean;
  /** The period ends before it begins: it was not applied, and the form shows a message. */
  periodReversed: boolean;
  /** Whether there is any task at all, whatever the filters. Tells "no tasks yet" from "no match". */
  hasAnyTask: boolean;
};

/** Tabs that show the newest planned day first (design B1, "Sortering"). */
const NEWEST_FIRST: readonly string[] = ["cancelled"];

/**
 * The order of the list (design B1, "Sortering"). Afgewerkt (the list for invoicing) and
 * Gefactureerd go by the newest completion first, by the moment of completing, then the highest
 * task number (Gefactureerd as well since #93: the period of that tab is the day of completing,
 * so the list shows and follows the same day). The other tabs go by planned day and start time,
 * newest first for Geannuleerd.
 */
function orderBy(tab: TaskOverviewFilters["tab"]): SQL[] {
  if (tab === "completed" || tab === "invoiced") {
    return [desc(taskCompletions.completedAt), desc(tasks.number)];
  }
  const direction = NEWEST_FIRST.includes(tab) ? desc : asc;
  return [direction(tasks.scheduledDate), direction(tasks.startTime), direction(tasks.number)];
}

/** The technicians for the filter: active and switched off, not the invited ones (they have no tasks). */
export async function queryFilterTechnicians(
  db: Pick<Database, "select">,
): Promise<FilterTechnician[]> {
  const rows = await db
    .select({ id: profiles.id, fullName: profiles.fullName, isActive: profiles.isActive })
    .from(profiles)
    .where(and(eq(profiles.role, "technician"), eq(profiles.invitePending, false)))
    .orderBy(asc(profiles.id));
  return rows.sort((a, b) =>
    a.fullName.localeCompare(b.fullName, "nl-BE", { sensitivity: "base" }),
  );
}

/** Longest piece of the instructions that is read: lists only show the first line. */
const INSTRUCTIONS_PREVIEW_LENGTH = 300;

/**
 * Every status but Gefactureerd. The unfiltered count of Gefactureerd is "all completions minus the
 * completions of these statuses", so it must be all of them. The application never leaves a
 * completion on a task of another status (resetting and cancelling are refused for a completed
 * task), but the database does not enforce that (issue #253); a stray completion must not be
 * counted as invoiced, so the count does not rely on it.
 */
const statusesBesidesInvoiced = taskStatuses.filter((status) => status !== "invoiced");

/** Statuses whose period is the day of completing; the other statuses use the planned day. */
const COMPLETION_DAY_STATUSES = ["completed", "invoiced"] as const satisfies readonly TaskStatus[];

/**
 * The conditions of the technician and period filters, which the counts and the list share.
 * An impossible period (end before start) is not applied.
 *
 * The period depends on the status (decided by Jurgen, 27/11/2026): for Afgewerkt and Gefactureerd
 * it is the day the technician completed the task (Belgian time, both days included, the same
 * rule as the export, so its link shows exactly the tasks of the file); for the other statuses it
 * is the planned day. It is decided per task, not per tab, so the numbers on the tabs add up: the
 * number on a tab is what that tab shows, "Actief" and "Alle" are the sum of their statuses.
 */
function extraConditions(filters: TaskOverviewFilters): SQL[] {
  const conditions: SQL[] = [];
  if (filters.technician) {
    conditions.push(eq(tasks.assigneeId, filters.technician));
  }
  if (periodApplies(filters)) {
    const period = or(
      and(notInArray(tasks.status, [...COMPLETION_DAY_STATUSES]), ...plannedDayConditions(filters)),
      and(
        inArray(tasks.status, [...COMPLETION_DAY_STATUSES]),
        ...completedBetween(filters.from, filters.to),
      ),
    );
    if (period) {
      conditions.push(period);
    }
  }
  return conditions;
}

/** Whether a period filter is set and possible (an end before the start is not applied). */
function periodApplies(filters: TaskOverviewFilters): boolean {
  return (filters.from !== null || filters.to !== null) && !isPeriodReversed(filters);
}

/** The period as conditions on the planned day. */
function plannedDayConditions(filters: TaskOverviewFilters): SQL[] {
  const planned: SQL[] = [];
  if (filters.from) {
    planned.push(gte(tasks.scheduledDate, filters.from));
  }
  if (filters.to) {
    planned.push(lte(tasks.scheduledDate, filters.to));
  }
  return planned;
}

type StatusCount = { status: TaskStatus; total: number };

/**
 * The number of tasks per status under the technician and period filters (not the tab).
 *
 * The statuses that go by the planned day are counted on `tasks` (through the index on the planned
 * day when there is a period). The statuses Afgewerkt and Gefactureerd are counted **through
 * their completion**, which is also what the list of those two tabs shows (`requiresCompletion`):
 * the number on a tab is then always the number of rows the tab can show, also for a task that
 * lost its completion (which should not exist, but would otherwise be counted and never shown).
 *
 * - With a period, or a technician: an inner join with `task_completions`, through the index on
 *   `completed_at`, or over the tasks of one technician.
 * - Without either (the first page view of everyone): the join of 235 000 invoiced tasks with
 *   their completions costs 130 to 460 ms (250 000 to 1 000 000 tasks). So Gefactureerd is
 *   counted as *all completions minus the completions of the other statuses*: a count of
 *   `task_completions` (about 20 ms) and a join of the 15 000 tasks that are not invoiced
 *   (about 40 ms). The same number, a third of the time.
 */
async function countPerStatus(
  db: Pick<Database, "select">,
  filters: TaskOverviewFilters,
): Promise<Partial<Record<TaskStatus, number>>> {
  const technician = filters.technician ? eq(tasks.assigneeId, filters.technician) : undefined;
  const total = sql<number>`count(*)::int`;
  const period = periodApplies(filters);
  const planned = db
    .select({ status: tasks.status, total })
    .from(tasks)
    .where(
      and(
        technician,
        notInArray(tasks.status, [...COMPLETION_DAY_STATUSES]),
        ...(period ? plannedDayConditions(filters) : []),
      ),
    )
    .groupBy(tasks.status);

  let groups: StatusCount[][];
  if (period || technician) {
    groups = await Promise.all([
      planned,
      db
        .select({ status: tasks.status, total })
        .from(tasks)
        .innerJoin(taskCompletions, eq(taskCompletions.taskId, tasks.id))
        .where(
          and(
            technician,
            inArray(tasks.status, [...COMPLETION_DAY_STATUSES]),
            ...(period ? completedBetween(filters.from, filters.to) : []),
          ),
        )
        .groupBy(tasks.status),
    ]);
  } else {
    const [plannedGroups, [{ total: completions }], otherGroups] = await Promise.all([
      planned,
      db.select({ total }).from(taskCompletions),
      db
        .select({ status: tasks.status, total })
        .from(tasks)
        .innerJoin(taskCompletions, eq(taskCompletions.taskId, tasks.id))
        .where(inArray(tasks.status, [...statusesBesidesInvoiced]))
        .groupBy(tasks.status),
    ]);
    const completedCount = otherGroups.find((group) => group.status === "completed")?.total ?? 0;
    const others = otherGroups.reduce((sum, group) => sum + group.total, 0);
    groups = [
      plannedGroups,
      [
        { status: "completed", total: completedCount },
        // The three counts run in parallel and are not one snapshot: a completion written in between
        // could make the difference briefly negative. A count is never below zero.
        { status: "invoiced", total: Math.max(0, completions - others) },
      ],
    ];
  }

  const perStatus: Partial<Record<TaskStatus, number>> = {};
  for (const { status, total: count } of groups.flat()) {
    if (taskStatuses.includes(status)) {
      perStatus[status] = (perStatus[status] ?? 0) + count;
    }
  }
  return perStatus;
}

/**
 * On the tabs Afgewerkt and Gefactureerd every task has a completion (design chapter 5), and the
 * list is sorted by the moment of completing. Saying so ("has a completion") turns the left join
 * into an inner join, which lets the database walk the index on `completed_at` and stop after one
 * page. Without it, it joined and sorted all 235 000 invoiced tasks of the volume seed: 400 to
 * 800 ms for the first page, against 6 ms now.
 */
function requiresCompletion(tab: TaskOverviewFilters["tab"]): SQL | undefined {
  return tab === "completed" || tab === "invoiced" ? isNotNull(taskCompletions.taskId) : undefined;
}

function tabCondition(tab: TaskOverviewFilters["tab"]): SQL | undefined {
  if (tab === "all") {
    return undefined;
  }
  if (tab === "active") {
    return inArray(tasks.status, [...activeStatuses]);
  }
  return eq(tasks.status, tab);
}

/**
 * The data of B1 for already validated filters. The counts follow the technician and period
 * filter (so a tab's number is what the tab shows) but not the tab itself. A technician that is
 * not in the database is dropped from the filters, so the page never says "all technicians"
 * while it shows the tasks of nobody.
 */
export async function queryTaskOverview(
  db: Pick<Database, "select">,
  requested: TaskOverviewFilters,
): Promise<TaskOverview> {
  const technicians = await queryFilterTechnicians(db);
  const filters: TaskOverviewFilters = {
    ...requested,
    page: 1, // replaced below, when the number of pages is known
    technician: technicians.some((t) => t.id === requested.technician)
      ? requested.technician
      : null,
  };
  const extra = extraConditions(filters);

  const assignee = alias(profiles, "assignee");

  const [perStatusMap, anyTask] = await Promise.all([
    countPerStatus(db, filters),
    db.select({ id: tasks.id }).from(tasks).limit(1),
  ]);
  const counts = countsPerTab(perStatusMap);

  // A page that is too high (a bookmark, or tasks that were removed from the tab) shows the last one.
  const { pageCount, truncated } = limitOverview(counts[filters.tab]);
  const page = Math.min(Math.max(1, requested.page), pageCount);

  const rows = await db
    .select({
      id: tasks.id,
      number: tasks.number,
      version: taskVersion,
      scheduledDate: tasks.scheduledDate,
      startTime: tasks.startTime,
      customerName: customers.name,
      city: tasks.locationCity,
      workType: tasks.workType,
      // Only the start: a list shows the first line, and instructions can be long.
      instructions: sql<string>`left(${tasks.instructions}, ${INSTRUCTIONS_PREVIEW_LENGTH})`,
      status: tasks.status,
      technicianName: assignee.fullName,
      pickedUpAt: tasks.pickedUpAt,
      completedAt: taskCompletions.completedAt,
      minutes: sql<
        number | null
      >`coalesce(${taskCompletions.correctedMinutes}, ${taskCompletions.workedMinutes})`,
      corrected: sql<boolean>`${taskCompletions.correctedMinutes} is not null`,
    })
    .from(tasks)
    .innerJoin(customers, eq(customers.id, tasks.customerId))
    .leftJoin(assignee, eq(assignee.id, tasks.assigneeId))
    .leftJoin(taskCompletions, eq(taskCompletions.taskId, tasks.id))
    .where(and(tabCondition(filters.tab), requiresCompletion(filters.tab), ...extra))
    .orderBy(...orderBy(filters.tab))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  return {
    filters: { ...filters, page },
    technicians,
    counts,
    rows: rows.map((row) => ({ ...row, corrected: row.corrected === true })),
    page,
    pageCount,
    truncated,
    periodReversed: isPeriodReversed(filters),
    hasAnyTask: anyTask.length > 0,
  };
}

/**
 * The overview for B1. Checks the role itself, before anything is read (ADR-0002, rule 3):
 * it holds customer names and instructions, so it is for backoffice only. Throws an
 * `AuthError` for anyone else. `searchParams` is parsed here; invalid values are ignored.
 */
export async function getTaskOverview(
  searchParams: Record<string, string | string[] | undefined>,
): Promise<TaskOverview> {
  await requireRole("backoffice");
  return queryTaskOverview(getDb(), parseTaskOverviewParams(searchParams));
}
