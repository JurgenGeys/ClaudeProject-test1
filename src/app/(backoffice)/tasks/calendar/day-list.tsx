import { TriangleAlert } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/status-badge";
import { isLocked, shortDay } from "@/lib/planning/block-text";
import type { Calendar, CalendarColumn, CalendarTask } from "@/lib/planning/calendar-view";
import { formatClock, type PlannedTask } from "@/lib/planning/day-plan";
import { CALENDAR_MESSAGES, DAY_START_MESSAGES } from "@/lib/planning/labels";
import { formatTaskNumber, workTypeLabel } from "@/lib/tasks/labels";
import { cn } from "@/lib/utils";

function ListedTask({ task }: { task: PlannedTask<CalendarTask> }) {
  return (
    <li>
      <Link
        href={`/tasks/${task.number}`}
        className={cn(
          "block rounded-md border p-3 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50",
          task.shortage === null ? "border-border" : "border-red-600",
        )}
      >
        <span className="flex justify-between gap-2">
          <span className="font-medium tabular-nums">
            {formatClock(task.start)} tot {formatClock(task.end)}
          </span>{" "}
          <StatusBadge status={task.status} />
        </span>{" "}
        <span className="block">
          {formatTaskNumber(task.number)} {task.customerName}, {task.city}
        </span>{" "}
        <span className="block text-muted-foreground">
          {workTypeLabel(task.workType)}
          {isLocked(task.status) ? ` · ${CALENDAR_MESSAGES.locked}` : ""}
        </span>{" "}
        {task.shortage === null ? null : (
          <span className="flex items-center gap-1 font-medium text-red-700">
            <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
            {CALENDAR_MESSAGES.overlap(task.shortage)}
          </span>
        )}
      </Link>
    </li>
  );
}

function ListedDay({ column, today }: { column: CalendarColumn; today: string }) {
  const { day, plan, technician, dayStart } = column;
  const name = technician.isActive
    ? technician.fullName
    : `${technician.fullName} ${CALENDAR_MESSAGES.switchedOff}`;
  const heading = `${name} · ${shortDay(day)}`;
  return (
    <section aria-label={heading} className="rounded-lg border border-border bg-card p-4">
      <h3 className="font-semibold">{heading}</h3>
      {dayStart.time !== null ? (
        <p className="mt-2 text-sm text-muted-foreground">
          {CALENDAR_MESSAGES.startInList(
            dayStart.time,
            dayStart.deviation ? DAY_START_MESSAGES.onlyThisDay(day === today) : undefined,
          )}
        </p>
      ) : technician.isActive ? (
        <Link
          href="/tasks/calendar/settings"
          className="mt-1 inline-flex min-h-11 items-center text-sm underline underline-offset-4"
        >
          {CALENDAR_MESSAGES.startTimeNotSet}
        </Link>
      ) : null}
      {plan.tasks.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{CALENDAR_MESSAGES.noTasksInColumn}</p>
      ) : (
        <ol className="mt-3 space-y-3 text-sm">
          {plan.tasks.map((task) => (
            <ListedTask key={task.number} task={task} />
          ))}
        </ol>
      )}
    </section>
  );
}

/** The calendar of a phone: the day, or each day of the week, of one technician. */
export function DayList({ calendar }: { calendar: Calendar }) {
  const columns = calendar.view === "day" ? calendar.columns.slice(0, 1) : calendar.columns;
  return (
    <div className="mt-4 space-y-3 md:hidden">
      {columns.map((column) => (
        <ListedDay key={column.day} column={column} today={calendar.today} />
      ))}
      <p className="text-sm text-muted-foreground">{CALENDAR_MESSAGES.moveHint}</p>
    </div>
  );
}
