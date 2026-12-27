import type { WorkType } from "@/lib/tasks/types";

/**
 * The list "Niet ingepland" next to the calendar (design B8, US-17): the open tasks, grouped as
 * the screen shows them. Pure functions over the rows that were read.
 */

export type UnplannedTask = {
  number: number;
  /** `updated_at` of the task, sent along when it is dragged (see `taskVersion`). */
  version: string;
  /** `2026-11-23`, the planned day. */
  day: string;
  /** `HH:MM`. */
  startTime: string;
  estimatedMinutes: number;
  workType: WorkType;
  customerName: string;
  /** City of the place of work. */
  city: string;
};

/** `day` is `null` for the group of the tasks that are too late. */
export type UnplannedGroup = { day: string | null; tasks: UnplannedTask[] };

export type Unplanned = {
  groups: UnplannedGroup[];
  /** The number of tasks in the groups. */
  total: number;
  /** Open tasks from today on that are planned outside the period that is shown. */
  later: number;
};

/**
 * `tasks` are sorted on day and start time, and are those of before today or of the period.
 * A day before today counts as too late, also when the period shows it. Empty groups are left out.
 */
export function groupUnplanned(today: string, tasks: UnplannedTask[], later: number): Unplanned {
  const groups: UnplannedGroup[] = [];
  for (const task of tasks) {
    const day = task.day < today ? null : task.day;
    const last = groups.at(-1);
    if (last && last.day === day) {
      last.tasks.push(task);
    } else {
      groups.push({ day, tasks: [task] });
    }
  }
  return { groups, total: tasks.length, later };
}
