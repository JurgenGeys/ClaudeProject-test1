import type { TaskStatus } from "@/lib/tasks/types";
import { QUARTER_MINUTES } from "@/lib/time/format";
import type { MoveTaskData } from "@/lib/validation/move-task";

/**
 * Dragging on the calendar (design B8): the measures of the grid and the arithmetic of a drag,
 * as pure functions that the browser and the server share.
 */

export const PIXELS_PER_MINUTE = 1.6;
/** Room above the first hour, for the label of a start line at the very top. */
export const TOP_PADDING = 24;

/** The answer of the action `moveTask`; `null` when there is nothing to say. */
export type MoveTaskState =
  | null
  | { ok: true; message: string; undo: MoveTaskData | null }
  | {
      ok: false;
      message: string;
      /** Set for a picked up task: the message links to its page. */
      taskNumber?: number;
      /** The calendar is out of date: the message offers to reload it. */
      reload?: boolean;
    };

/** The task that is dragged, as the calendar shows it. */
export type DraggedTask = {
  number: number;
  version: string;
  status: TaskStatus;
  customerName: string;
  /** Planned arrival, in minutes since midnight. */
  start: number;
  duration: number;
  /** `null` for an open task of the list "Niet ingepland". */
  from: { day: string; technicianId: string; technicianName: string } | null;
};

/** A column of the grid: where a task can be dropped. */
export type DropTarget = {
  day: string;
  technicianId: string;
  /** How the column is named to the user: the technician, or the day in the week view. */
  label: string;
  technicianName: string;
  /** The hours the grid shows, in minutes since midnight. */
  rangeStart: number;
  rangeEnd: number;
};

/** A column and a time in it. */
export type Landing = DropTarget & { minutes: number };

/** The place of a moment in the body of a column, in pixels. */
export function topOfMinutes(minutes: number, rangeStart: number): number {
  return (minutes - rangeStart) * PIXELS_PER_MINUTE + TOP_PADDING;
}

/**
 * The quarter (US-19 AC-2) that a block lands on when its top is `offset` pixels below the top
 * of a column body, kept within the hours of the grid.
 */
export function minutesAt(offset: number, rangeStart: number, rangeEnd: number): number {
  const exact = rangeStart + (offset - TOP_PADDING) / PIXELS_PER_MINUTE;
  const quarter = Math.round(exact / QUARTER_MINUTES) * QUARTER_MINUTES;
  return Math.min(Math.max(quarter, rangeStart), rangeEnd - QUARTER_MINUTES);
}

/** The part of a rectangle that is needed here, in pixels of the window. */
export type Box = { left: number; top: number; width: number };

/**
 * Where an arrow key puts the top left corner of the dragged block: up and down a quarter, left
 * and right to the next column. A task from the list is not above a column yet: the first arrow
 * puts it in the first column (the last one for arrow left), at its planned time. `null` for any
 * other key, or without columns. `columns` are in the order of the screen.
 */
export function keyboardTarget(
  key: string,
  block: Box,
  columns: (Box & { rangeStart: number })[],
  plannedStart: number,
): { x: number; y: number } | null {
  const step = QUARTER_MINUTES * PIXELS_PER_MINUTE;
  const moves: Record<string, { column: number; y: number }> = {
    ArrowUp: { column: 0, y: -step },
    ArrowDown: { column: 0, y: step },
    ArrowLeft: { column: -1, y: 0 },
    ArrowRight: { column: 1, y: 0 },
  };
  const move = moves[key];
  if (!move || columns.length === 0) {
    return null;
  }
  const centre = block.left + block.width / 2;
  const index = columns.findIndex(
    (column) => centre >= column.left && centre < column.left + column.width,
  );
  if (index === -1) {
    const column = columns[key === "ArrowLeft" ? columns.length - 1 : 0]!;
    return { x: column.left, y: column.top + topOfMinutes(plannedStart, column.rangeStart) };
  }
  const column = columns[Math.min(Math.max(index + move.column, 0), columns.length - 1)]!;
  return { x: column.left, y: block.top + move.y };
}

/** Is the task dropped where it already is? */
export function isSamePlace(task: DraggedTask, landing: Landing): boolean {
  return (
    task.from !== null &&
    task.from.technicianId === landing.technicianId &&
    task.from.day === landing.day &&
    task.start === landing.minutes
  );
}

/** The form of a move, as `parseMoveTaskForm` reads it. */
export function moveTaskFormData(move: MoveTaskData): FormData {
  const data = new FormData();
  data.set("taskNumber", String(move.number));
  data.set("version", move.version);
  data.set("scheduledDate", move.scheduledDate);
  data.set("startTime", move.startTime);
  data.set("assigneeId", move.assigneeId ?? "");
  data.set("source", move.source);
  return data;
}
