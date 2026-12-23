import type { TaskStatus } from "@/lib/tasks/types";
import { formatDate } from "@/lib/time/format";

/** A picked up or finished task cannot be moved any more (calendar A29). */
export function isLocked(status: TaskStatus): boolean {
  return status === "picked_up" || status === "completed" || status === "invoiced";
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
