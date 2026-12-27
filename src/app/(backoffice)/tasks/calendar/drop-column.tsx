"use client";

import { useDroppable } from "@dnd-kit/core";
import type { CSSProperties, ReactNode } from "react";

import { formatClock } from "@/lib/planning/day-plan";
import { PIXELS_PER_MINUTE, topOfMinutes, type DropTarget } from "@/lib/planning/drag";
import { MOVE_MESSAGES } from "@/lib/planning/labels";
import { formatTaskNumber } from "@/lib/tasks/labels";

import { useBoard } from "./calendar-board";

/**
 * The body of a column: where a task is dropped. It shows the line with the hour under the
 * dragged block (US-19 AC-2) and, while a move is saved, the block in its new place.
 */
export function DropColumn({
  target,
  style,
  children,
}: {
  target: DropTarget;
  style: CSSProperties;
  children: ReactNode;
}) {
  const id = `column-${target.technicianId}-${target.day}`;
  const { setNodeRef } = useDroppable({ id, data: target });
  const { preview, pending } = useBoard();
  const isHere = (place: DropTarget) =>
    place.technicianId === target.technicianId && place.day === target.day;
  const saving = pending && isHere(pending.landing) ? pending : null;

  return (
    <div ref={setNodeRef} className="relative" style={style}>
      {children}
      {preview && isHere(preview) ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-primary"
          style={{ top: topOfMinutes(preview.minutes, target.rangeStart) }}
        >
          <span className="absolute top-0 right-1 rounded bg-primary px-1.5 text-[11px] leading-4 font-medium text-primary-foreground tabular-nums">
            {formatClock(preview.minutes)}
          </span>
        </div>
      ) : null}
      {saving ? (
        <div
          className="absolute inset-x-0.5 z-10 overflow-hidden rounded-md border-2 border-dashed border-primary bg-card px-1.5 text-xs leading-4"
          style={{
            top: topOfMinutes(saving.landing.minutes, target.rangeStart),
            height: saving.task.duration * PIXELS_PER_MINUTE,
          }}
        >
          <span className="block font-semibold tabular-nums">
            {formatTaskNumber(saving.task.number)} · {formatClock(saving.landing.minutes)}
          </span>
          <span className="block truncate text-muted-foreground">{MOVE_MESSAGES.saving}</span>
        </div>
      ) : null}
    </div>
  );
}
