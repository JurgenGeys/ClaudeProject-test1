import { addDays } from "@/lib/tasks/my-tasks-groups";
import type { TaskStatus, WorkType } from "@/lib/tasks/types";
import type { CalendarParams, CalendarView } from "@/lib/validation/calendar";

import { planDay, type DayPlan, type DayTask } from "./day-plan";
import type { DayStart } from "./day-starts";

/**
 * What the calendar shows for the chosen view, date and technician (design B8): pure functions
 * over the rows that were read.
 */

export type CalendarTask = DayTask & {
  /** `updated_at` of the task, sent along when it is dragged (see `taskVersion`). */
  version: string;
  /** `2026-11-23`. */
  day: string;
  technicianId: string;
  status: TaskStatus;
  workType: WorkType;
  customerName: string;
  /** City of the place of work. */
  city: string;
};

export type CalendarTechnician = {
  id: string;
  fullName: string;
  isActive: boolean;
  /** `HH:MM`, or `null` when not set. */
  startTime: string | null;
};

/** One column: a technician on a day. */
export type CalendarColumn = {
  day: string;
  technician: CalendarTechnician;
  plan: DayPlan<CalendarTask>;
  /**
   * The start time of this day: the deviation, else the default, else `null` (rule 5 of design
   * chapter 4). `technician.startTime` stays the default.
   */
  dayStart: { time: string | null; deviation: boolean };
};

export type Calendar = {
  view: CalendarView;
  date: string;
  today: string;
  /** The technician of the address (day view) or of the columns (week view); `null` is everybody. */
  technicianId: string | null;
  /** Who can be chosen: the active technicians and those with tasks in the period (US-15 AC-5). */
  technicians: CalendarTechnician[];
  columns: CalendarColumn[];
};

const DAYS_PER_WEEK = 7;
const WORKING_DAYS = 5;

/** The day itself, or the Monday to Sunday that holds it. */
export function periodDays(view: CalendarView, date: string): string[] {
  if (view === "day") {
    return [date];
  }
  // `getUTCDay` counts from Sunday; the week starts on Monday.
  const sinceMonday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % DAYS_PER_WEEK;
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => addDays(date, index - sinceMonday));
}

function column(
  day: string,
  technician: CalendarTechnician,
  tasks: CalendarTask[],
  dayStarts: DayStart[],
): CalendarColumn {
  const own = tasks.filter((task) => task.day === day && task.technicianId === technician.id);
  const deviation = dayStarts.find(
    (start) => start.day === day && start.technicianId === technician.id,
  );
  return {
    day,
    technician,
    plan: planDay(own),
    dayStart: {
      time: deviation?.startTime ?? technician.startTime,
      deviation: deviation !== undefined,
    },
  };
}

/** Week view: Monday to Friday, Saturday and Sunday only with a task (assumption AO-K1). */
function weekColumns(
  date: string,
  technician: CalendarTechnician | undefined,
  tasks: CalendarTask[],
  dayStarts: DayStart[],
): CalendarColumn[] {
  if (!technician) {
    return [];
  }
  return periodDays("week", date)
    .map((day) => column(day, technician, tasks, dayStarts))
    .filter(({ plan }, index) => index < WORKING_DAYS || plan.tasks.length > 0);
}

/**
 * `technicians` are sorted by name; `tasks` are those of the whole period. A technician in the
 * address who is not in the list to choose from is ignored.
 */
export function buildCalendar(
  params: CalendarParams,
  today: string,
  technicians: CalendarTechnician[],
  tasks: CalendarTask[],
  dayStarts: DayStart[] = [],
): Calendar {
  const date = params.date ?? today;
  const busy = new Set(tasks.map((task) => task.technicianId));
  const choices = technicians.filter(({ id, isActive }) => isActive || busy.has(id));
  const chosen = choices.find(({ id }) => id === params.technician);
  const shared = { view: params.view, date, today, technicians: choices };

  if (params.view === "week") {
    const technician = chosen ?? choices.find(({ isActive }) => isActive) ?? choices[0];
    return {
      ...shared,
      technicianId: technician?.id ?? null,
      columns: weekColumns(date, technician, tasks, dayStarts),
    };
  }
  return {
    ...shared,
    technicianId: chosen?.id ?? null,
    columns: (chosen ? [chosen] : choices).map((technician) =>
      column(date, technician, tasks, dayStarts),
    ),
  };
}
