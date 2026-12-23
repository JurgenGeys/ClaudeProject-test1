import { formatTaskNumber, taskStatusLabel, workTypeLabel } from "@/lib/tasks/labels";
import type { TaskStatus } from "@/lib/tasks/types";
import { formatDate } from "@/lib/time/format";

import type { CalendarTask } from "./calendar-view";
import { formatClock, type PlannedTask } from "./day-plan";
import { CALENDAR_MESSAGES } from "./labels";

/** A picked up or finished task cannot be moved any more (calendar A29). */
export function isLocked(status: TaskStatus): boolean {
  return status === "picked_up" || status === "completed" || status === "invoiced";
}

/** The accessible name of a block: all of it, also what a short block has no room for. */
export function blockName(task: PlannedTask<CalendarTask>): string {
  return [
    `Taak ${formatTaskNumber(task.number)}`,
    task.customerName,
    task.city,
    workTypeLabel(task.workType),
    `${formatClock(task.start)} tot ${formatClock(task.end)}`,
    taskStatusLabel(task.status),
    ...(isLocked(task.status) ? [CALENDAR_MESSAGES.locked] : []),
    ...(task.shortage === null ? [] : [CALENDAR_MESSAGES.overlap(task.shortage)]),
  ].join(", ");
}

/** `ma 23/11`: a day without the year, for column heads and the week. */
export function shortDay(day: string): string {
  return formatDate(day).slice(0, -"/2026".length);
}

/** `ma 23/11/2026` for a day, `week 23/11 tot 27/11` for the columns of a week. */
export function periodTitle(view: "day" | "week", days: string[]): string {
  if (view === "day") {
    return formatDate(days[0]!);
  }
  // Only the day and month: `23/11`, without the name of the day.
  const dayMonth = (day: string) => shortDay(day).split(" ")[1];
  return `week ${dayMonth(days[0]!)} tot ${dayMonth(days[days.length - 1]!)}`;
}
