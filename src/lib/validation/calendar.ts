import { z } from "@/lib/zod";

import { dayParam } from "./task-overview";

/**
 * The query parameters of the calendar (design B8), read from the URL:
 *
 *   /tasks/calendar?view=week&date=2026-11-23&technician=<uuid>
 *
 * Like on B1 every parameter is validated on its own and an invalid one is ignored.
 */

export const calendarViews = ["day", "week"] as const;
export type CalendarView = (typeof calendarViews)[number];

export type CalendarParams = {
  view: CalendarView;
  /** `2026-11-23`, or `null` for today. */
  date: string | null;
  /** Id of the technician, or `null` when none is chosen. */
  technician: string | null;
};

const viewParam = z.enum(calendarViews);
const technicianParam = z.uuid();

type RawParams = Record<string, string | string[] | undefined>;

/** The parsed value, or `null` when the parameter is absent, invalid or given more than once. */
function readParam<T>(schema: z.ZodType<T>, value: string | string[] | undefined): T | null {
  const parsed = schema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** Reads `searchParams`. Never throws. */
export function parseCalendarParams(raw: RawParams): CalendarParams {
  return {
    view: readParam(viewParam, raw.view) ?? "day",
    date: readParam(dayParam, raw.date),
    technician: readParam(technicianParam, raw.technician),
  };
}

/** The address of the calendar; default values are left out. */
export function calendarHref(params: Partial<CalendarParams>): string {
  const query = new URLSearchParams();
  if (params.view === "week") {
    query.set("view", params.view);
  }
  if (params.date) {
    query.set("date", params.date);
  }
  if (params.technician) {
    query.set("technician", params.technician);
  }
  const text = query.toString();
  return text ? `/tasks/calendar?${text}` : "/tasks/calendar";
}
