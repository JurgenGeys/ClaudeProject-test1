import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { periodTitle } from "@/lib/planning/block-text";
import type { Calendar } from "@/lib/planning/calendar-view";
import { CALENDAR_MESSAGES } from "@/lib/planning/labels";
import { addDays } from "@/lib/tasks/my-tasks-groups";
import { calendarHref, calendarViews, type CalendarView } from "@/lib/validation/calendar";
import { cn } from "@/lib/utils";

const VIEW_LABELS: Record<CalendarView, string> = { day: "Dag", week: "Week" };
const STEP_DAYS: Record<CalendarView, number> = { day: 1, week: 7 };

/** Vandaag, Vorige, Volgende and the period that is shown. */
function PeriodNavigation({ calendar }: { calendar: Calendar }) {
  const { view, date, technicianId: technician } = calendar;
  const step = (direction: 1 | -1) =>
    calendarHref({ view, technician, date: addDays(date, direction * STEP_DAYS[view]) });
  const days = calendar.columns.map((column) => column.day);
  return (
    <>
      <div className="flex gap-1">
        <Button asChild variant="outline" className="h-11 px-3 md:h-10">
          <Link href={calendarHref({ view, technician })}>Vandaag</Link>
        </Button>
        <Button asChild variant="outline" className="size-11 md:size-10">
          <Link href={step(-1)}>
            <ChevronLeft aria-hidden="true" />
            <span className="sr-only">Vorige</span>
          </Link>
        </Button>
        <Button asChild variant="outline" className="size-11 md:size-10">
          <Link href={step(1)}>
            <ChevronRight aria-hidden="true" />
            <span className="sr-only">Volgende</span>
          </Link>
        </Button>
      </div>
      <h2 className="inline-flex h-11 items-center text-lg font-semibold md:h-10">
        {periodTitle(view, days)}
      </h2>
    </>
  );
}

function ViewChoice({ calendar }: { calendar: Calendar }) {
  const { date, today, technicianId: technician } = calendar;
  return (
    <nav aria-label="Dag of week" className="flex rounded-md bg-muted p-1 text-sm font-medium">
      {calendarViews.map((view) => (
        <Link
          key={view}
          href={calendarHref({ view, technician, date: date === today ? null : date })}
          aria-current={view === calendar.view ? "page" : undefined}
          className={cn(
            "inline-flex min-h-11 items-center rounded px-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:min-h-9",
            view === calendar.view
              ? "bg-background shadow-sm"
              : "text-foreground/80 hover:bg-background/60 hover:text-foreground",
          )}
        >
          {VIEW_LABELS[view]}
        </Link>
      ))}
    </nav>
  );
}

/**
 * The filter on technician, as a plain GET form like the filters of B1. `allOption` adds "Alle
 * techniekers"; a list of one technician (week view, phone) has no such choice.
 */
function TechnicianFilter({
  calendar,
  id,
  selected,
  allOption,
  className,
}: {
  calendar: Calendar;
  id: string;
  selected: string;
  allOption: boolean;
  className?: string;
}) {
  return (
    <form
      // `defaultValue` only counts when the field is created; see `TaskFilters`.
      key={calendarHref({ ...calendar, technician: selected })}
      method="get"
      action="/tasks/calendar"
      className={cn("items-end gap-2", className)}
    >
      {calendar.view === "week" ? <input type="hidden" name="view" value="week" /> : null}
      {calendar.date === calendar.today ? null : (
        <input type="hidden" name="date" value={calendar.date} />
      )}
      <div className="grid gap-1">
        <Label htmlFor={id} className="text-xs">
          Technieker
        </Label>
        <NativeSelect
          id={id}
          name="technician"
          defaultValue={selected}
          className="h-11 w-auto md:h-10"
        >
          {allOption ? <option value="">Alle techniekers</option> : null}
          {calendar.technicians.map((technician) => (
            <option key={technician.id} value={technician.id}>
              {technician.isActive
                ? technician.fullName
                : `${technician.fullName} ${CALENDAR_MESSAGES.switchedOff}`}
            </option>
          ))}
        </NativeSelect>
      </div>
      <Button type="submit" variant="outline" className="h-11 px-4 md:h-10">
        Filteren
      </Button>
    </form>
  );
}

export function CalendarToolbar({ calendar }: { calendar: Calendar }) {
  const all = calendar.view === "day";
  return (
    <div className="mt-4 flex flex-wrap items-end gap-3">
      <PeriodNavigation calendar={calendar} />
      <ViewChoice calendar={calendar} />
      <TechnicianFilter
        calendar={calendar}
        id="calendar-technician"
        selected={calendar.technicianId ?? ""}
        allOption={all}
        className="hidden md:flex"
      />
      {/* The list on a phone is always of one technician: the chosen one, or the first. */}
      <TechnicianFilter
        calendar={calendar}
        id="day-list-technician"
        selected={calendar.columns[0]!.technician.id}
        allOption={false}
        className="flex md:hidden"
      />
    </div>
  );
}
