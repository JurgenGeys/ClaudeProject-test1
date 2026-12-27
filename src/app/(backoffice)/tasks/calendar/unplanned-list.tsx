import Link from "next/link";

import { shortDay } from "@/lib/planning/block-text";
import { minutesOfDay } from "@/lib/planning/day-plan";
import { CALENDAR_MESSAGES } from "@/lib/planning/labels";
import type { Unplanned, UnplannedGroup, UnplannedTask } from "@/lib/planning/unplanned";
import { formatTaskNumber, workTypeLabel } from "@/lib/tasks/labels";
import { formatHours } from "@/lib/time/format";
import { cn } from "@/lib/utils";
import { taskOverviewHref } from "@/lib/validation/task-overview";

import { DraggableTask } from "./draggable-task";

function UnplannedItem({ task }: { task: UnplannedTask }) {
  return (
    <li>
      <DraggableTask
        task={{
          number: task.number,
          version: task.version,
          status: "open",
          customerName: task.customerName,
          start: minutesOfDay(task.startTime),
          duration: task.estimatedMinutes,
          from: null,
        }}
        href={`/tasks/${task.number}`}
        className="block rounded-md border border-border p-3 text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="flex flex-wrap justify-between gap-x-2 text-xs tabular-nums">
          <span>{formatTaskNumber(task.number)}</span>{" "}
          <span>
            {shortDay(task.day)} · {task.startTime} · {formatHours(task.estimatedMinutes)}
          </span>
        </span>{" "}
        <span className="block font-medium">{task.customerName}</span>{" "}
        <span className="block text-xs">
          {task.city} · {workTypeLabel(task.workType)}
        </span>
      </DraggableTask>
    </li>
  );
}

function Group({ group, today }: { group: UnplannedGroup; today: string }) {
  const late = group.day === null;
  const title =
    group.day === null
      ? CALENDAR_MESSAGES.unplannedLate
      : `${shortDay(group.day)}${group.day === today ? " (vandaag)" : ""}`;
  // Not a region: a column of the week view has the same name.
  const id = `unplanned-${group.day ?? "late"}`;
  return (
    <div>
      <h3 id={id} className={cn("text-xs font-semibold uppercase", late && "text-destructive")}>
        {title}
      </h3>
      <ul aria-labelledby={id} className="mt-2 space-y-2">
        {group.tasks.map((task) => (
          <UnplannedItem key={task.number} task={task} />
        ))}
      </ul>
    </div>
  );
}

/** The open tasks next to the calendar (US-17); under it on a narrow screen. */
export function UnplannedList({ unplanned, today }: { unplanned: Unplanned; today: string }) {
  const { groups, total, later } = unplanned;
  return (
    <aside aria-labelledby="unplanned-title" className="mt-4 lg:w-72 lg:shrink-0">
      <div className="rounded-lg border border-border bg-card p-4">
        <h2 id="unplanned-title" className="font-semibold">
          {CALENDAR_MESSAGES.unplanned} <span className="font-normal">{total}</span>
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {CALENDAR_MESSAGES.unplannedHint}{" "}
          <span className="hidden md:inline">{CALENDAR_MESSAGES.unplannedDragHint}</span>
        </p>
        {total === 0 && later === 0 ? (
          <p className="mt-3 text-sm">{CALENDAR_MESSAGES.nothingUnplanned}</p>
        ) : null}
        <div className="mt-3 space-y-4">
          {groups.map((group) => (
            <Group key={group.day ?? "late"} group={group} today={today} />
          ))}
        </div>
        {later === 0 ? null : (
          <Link
            href={taskOverviewHref({ tab: "open" })}
            className="mt-3 inline-flex min-h-11 items-center text-sm underline underline-offset-4 md:min-h-0"
          >
            {CALENDAR_MESSAGES.openLater(later)}
          </Link>
        )}
      </div>
    </aside>
  );
}
