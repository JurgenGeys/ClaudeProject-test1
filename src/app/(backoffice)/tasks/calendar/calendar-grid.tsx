import { TriangleAlert } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/status-badge";
import { isLocked, shortDay } from "@/lib/planning/block-text";
import type { Calendar, CalendarColumn, CalendarTask } from "@/lib/planning/calendar-view";
import { formatClock, gridRange, minutesOfDay, type PlannedTask } from "@/lib/planning/day-plan";
import { PIXELS_PER_MINUTE, TOP_PADDING, topOfMinutes } from "@/lib/planning/drag";
import { CALENDAR_MESSAGES, DAY_START_MESSAGES } from "@/lib/planning/labels";
import { formatTaskNumber, workTypeLabel } from "@/lib/tasks/labels";
import { cn } from "@/lib/utils";

import { DayStartLine } from "./day-start-line";
import { DraggableTask } from "./draggable-task";
import { DropColumn } from "./drop-column";

/** A block of at most half an hour has one line under its number (design B8). */
const SHORT_BLOCK_MINUTES = 30;
/** A block of a quarter only has room for the line with its number. */
const ONE_LINE_BLOCK_MINUTES = 15;

/** The place of a moment in the body of the grid, in pixels. */
type Scale = (minutes: number) => number;

function Warning({ shortage, className }: { shortage: number; className?: string }) {
  return (
    <span className={cn("flex items-center gap-1 font-medium text-red-700", className)}>
      <TriangleAlert aria-hidden="true" className="size-3 shrink-0" />
      <span className="truncate">{CALENDAR_MESSAGES.overlap(shortage)}</span>
    </span>
  );
}

/**
 * The lines under the number. What a short block has no room for stays in the text of the link for
 * screen readers.
 */
function BlockDetails({ task }: { task: PlannedTask<CalendarTask> }) {
  const duration = task.end - task.start;
  const oneLineOnly = duration <= ONE_LINE_BLOCK_MINUTES;
  const short = duration <= SHORT_BLOCK_MINUTES;
  const warning =
    task.shortage === null ? null : (
      <Warning shortage={task.shortage} className={cn(oneLineOnly && "sr-only")} />
    );
  const place = [
    task.city,
    workTypeLabel(task.workType),
    ...(isLocked(task.status) ? [CALENDAR_MESSAGES.locked] : []),
  ].join(" · ");
  if (short) {
    return (
      <>
        {warning}{" "}
        <span className={cn("block truncate", (oneLineOnly || warning) && "sr-only")}>
          <span className="font-semibold">{task.customerName}</span> · {place}
        </span>
      </>
    );
  }
  return (
    <>
      {warning} <span className="block truncate font-semibold">{task.customerName}</span>{" "}
      <span className="block truncate text-muted-foreground">{place}</span>
    </>
  );
}

/**
 * The name of the link is its text, so what is visible is part of it (WCAG 2.5.3). What is only
 * read aloud comes before or after the visible text, never in between.
 */
function Block({
  task,
  technicianName,
  top,
}: {
  task: PlannedTask<CalendarTask>;
  technicianName: string;
  top: Scale;
}) {
  return (
    <li
      className="absolute px-0.5"
      style={{
        top: top(task.start),
        height: (task.end - task.start) * PIXELS_PER_MINUTE,
        left: `${(task.lane / task.lanes) * 100}%`,
        width: `${100 / task.lanes}%`,
      }}
    >
      <DraggableTask
        task={{
          number: task.number,
          version: task.version,
          status: task.status,
          customerName: task.customerName,
          start: task.start,
          duration: task.end - task.start,
          from: { day: task.day, technicianId: task.technicianId, technicianName },
        }}
        href={`/tasks/${task.number}`}
        className={cn(
          "relative block h-full overflow-hidden rounded-md border bg-card px-1.5 text-xs leading-4 shadow-xs outline-none hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50",
          task.shortage === null ? "border-input" : "border-red-600 ring-1 ring-red-600",
        )}
      >
        <span className="sr-only">Taak</span>{" "}
        {/* Wraps when blocks stand side by side, so the number and the hour stay readable. */}
        <span className="flex flex-wrap items-center justify-between gap-x-1">
          <span className="flex items-center gap-1 tabular-nums">
            {task.shortage !== null && task.end - task.start <= ONE_LINE_BLOCK_MINUTES ? (
              <TriangleAlert aria-hidden="true" className="size-3 shrink-0 text-red-700" />
            ) : null}
            {formatTaskNumber(task.number)} · {formatClock(task.start)}
          </span>{" "}
          <StatusBadge status={task.status} className="px-1.5 py-0 text-[10px] leading-4" />
        </span>{" "}
        <BlockDetails task={task} /> <span className="sr-only">tot {formatClock(task.end)}</span>
      </DraggableTask>
    </li>
  );
}

function ColumnHead({ column, title }: { column: CalendarColumn; title: string }) {
  const { plan, technician } = column;
  return (
    <div className="h-24 border-b border-border px-3 py-2 text-xs">
      <h3 className="truncate text-sm font-semibold">{title}</h3>
      {/* Muted text is too faint on the grey column of a switched-off technician. */}
      <p className={technician.isActive ? "text-muted-foreground" : "text-foreground/80"}>
        {plan.firstStart === null || plan.end === null
          ? CALENDAR_MESSAGES.noTasksInColumn
          : `eerste taak ${formatClock(plan.firstStart)} · einde ${formatClock(plan.end)}`}
      </p>
      {plan.warnings > 0 ? (
        <p className="flex items-center gap-1 font-medium text-red-700">
          <TriangleAlert aria-hidden="true" className="size-3" />
          {CALENDAR_MESSAGES.warnings(plan.warnings)}
        </p>
      ) : null}
      {column.dayStart.time === null && technician.isActive ? (
        <Link href="/tasks/calendar/settings" className="underline underline-offset-4">
          {CALENDAR_MESSAGES.startTimeNotSet}
        </Link>
      ) : null}
    </div>
  );
}

/** The line of the start time of this day; only an active technician can get another one. */
function StartLine({ column, today, top }: { column: CalendarColumn; today: string; top: Scale }) {
  const { technician, day, dayStart } = column;
  const { time, deviation } = dayStart;
  const offset = time === null ? 0 : top(minutesOfDay(time));
  const suffix = deviation ? ` (${DAY_START_MESSAGES.onlyThisDay(day === today)})` : "";
  const text = time === null ? "" : `${CALENDAR_MESSAGES.startLine(time)}${suffix}`;
  if (technician.isActive) {
    return (
      <DayStartLine
        technician={technician}
        day={day}
        dayLabel={shortDay(day)}
        time={time}
        deviation={deviation}
        text={text}
        top={offset}
      />
    );
  }
  return time === null ? null : (
    <p
      className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-foreground/50"
      style={{ top: offset }}
    >
      <span className="absolute bottom-0.5 left-1 rounded border border-input bg-card px-1.5 text-[11px] leading-4 font-medium">
        {text}
      </span>
    </p>
  );
}

function Column({
  column,
  title,
  today,
  top,
  range,
}: {
  column: CalendarColumn;
  title: string;
  today: string;
  top: Scale;
  range: { start: number; end: number };
}) {
  const { isActive } = column.technician;
  return (
    <section
      aria-label={title}
      className={cn(
        "w-56 shrink-0 grow border-r border-border last:border-r-0",
        !isActive && "bg-muted",
      )}
    >
      <ColumnHead column={column} title={title} />
      <DropColumn
        target={{
          day: column.day,
          technicianId: column.technician.id,
          technicianName: column.technician.fullName,
          label: title,
          rangeStart: range.start,
          rangeEnd: range.end,
        }}
        style={{
          height: top(range.end),
          // A faint line per hour.
          backgroundImage: `repeating-linear-gradient(to bottom, var(--border) 0 1px, transparent 1px ${60 * PIXELS_PER_MINUTE}px)`,
          backgroundPositionY: TOP_PADDING,
        }}
      >
        <ul>
          {column.plan.tasks.map((task) => (
            <Block
              key={task.number}
              task={task}
              technicianName={column.technician.fullName}
              top={top}
            />
          ))}
        </ul>
        <StartLine column={column} today={today} top={top} />
      </DropColumn>
    </section>
  );
}

function columnTitle(column: CalendarColumn, calendar: Calendar): string {
  if (calendar.view === "week") {
    return `${shortDay(column.day)}${column.day === calendar.today ? " · vandaag" : ""}`;
  }
  const { fullName, isActive } = column.technician;
  return isActive ? fullName : `${fullName} ${CALENDAR_MESSAGES.switchedOff}`;
}

/** The hour labels left of the columns; every block names its own time, so not read aloud. */
function TimeAxis({ hours, top, height }: { hours: number[]; top: Scale; height: number }) {
  return (
    <div aria-hidden="true" className="w-14 shrink-0 border-r border-border">
      <div className="h-24 border-b border-border" />
      <div className="relative" style={{ height }}>
        {hours.map((minutes) => (
          <span
            key={minutes}
            className="absolute right-2 -translate-y-1/2 text-xs text-muted-foreground tabular-nums"
            style={{ top: top(minutes) }}
          >
            {formatClock(minutes)}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The calendar of a wide screen: a column per technician (day) or per day (week). */
export function CalendarGrid({ calendar }: { calendar: Calendar }) {
  const { columns } = calendar;
  const startTimes = columns.flatMap(({ dayStart }) =>
    dayStart.time === null ? [] : [minutesOfDay(dayStart.time)],
  );
  const range = gridRange(
    columns.map((column) => column.plan),
    startTimes,
  );
  const top: Scale = (minutes) => topOfMinutes(minutes, range.start);
  const height = top(range.end);
  const hours = Array.from(
    { length: (range.end - range.start) / 60 },
    (_, index) => range.start + index * 60,
  );

  return (
    <div className="mt-4 hidden md:block">
      <div
        role="region"
        aria-label="Kalender"
        // A region that scrolls sideways has to be reachable with the keyboard.
        tabIndex={0}
        className="overflow-x-auto rounded-lg border border-border bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <div className="flex w-max min-w-full">
          <TimeAxis hours={hours} top={top} height={height} />
          {columns.map((column) => (
            <Column
              key={`${column.technician.id} ${column.day}`}
              column={column}
              title={columnTitle(column, calendar)}
              today={calendar.today}
              top={top}
              range={range}
            />
          ))}
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{CALENDAR_MESSAGES.openHint}</p>
    </div>
  );
}
