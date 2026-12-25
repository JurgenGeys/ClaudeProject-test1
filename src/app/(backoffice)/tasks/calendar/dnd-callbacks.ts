import {
  pointerWithin,
  type Announcements,
  type CollisionDetection,
  type DragMoveEvent,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import { useCallback, useMemo, useRef } from "react";

import { formatClock } from "@/lib/planning/day-plan";
import {
  keyboardTarget,
  minutesAt,
  type DraggedTask,
  type DropTarget,
  type Landing,
} from "@/lib/planning/drag";
import { MOVE_MESSAGES } from "@/lib/planning/labels";
import { formatTaskNumber } from "@/lib/tasks/labels";

/** How dnd-kit is told where the columns are, what the arrow keys do and what to say. */

/**
 * The column the block is above: with a mouse the one under the pointer, with the keyboard the
 * one under the middle of the block. The collision carries the quarter the block is on.
 */
export const columnAndTime: CollisionDetection = (args) => {
  const { collisionRect, droppableContainers, droppableRects, pointerCoordinates } = args;
  const centre = collisionRect.left + collisionRect.width / 2;
  const found = pointerCoordinates
    ? pointerWithin(args).map(({ id }) => id)
    : droppableContainers
        .filter(({ id }) => {
          const rect = droppableRects.get(id);
          return rect && centre >= rect.left && centre < rect.left + rect.width;
        })
        .map(({ id }) => id);
  return found.flatMap((id) => {
    const container = droppableContainers.find((candidate) => candidate.id === id);
    const rect = droppableRects.get(id);
    const target = container?.data.current as DropTarget | undefined;
    if (!rect || !target) {
      return [];
    }
    const minutes = minutesAt(collisionRect.top - rect.top, target.rangeStart, target.rangeEnd);
    return [{ id, data: { droppableContainer: container, value: 0, minutes } }];
  });
};

export const arrowKeys: KeyboardCoordinateGetter = (event, { context }) => {
  const { collisionRect, droppableContainers, droppableRects, active } = context;
  if (!collisionRect || !active) {
    return undefined;
  }
  const columns = droppableContainers
    .getEnabled()
    .flatMap((container) => {
      const rect = droppableRects.get(container.id);
      const target = container.data.current as DropTarget | undefined;
      return rect && target
        ? [{ ...target, left: rect.left, top: rect.top, width: rect.width }]
        : [];
    })
    .sort((a, b) => a.left - b.left);
  const task = active.data.current as DraggedTask;
  const next = keyboardTarget(event.code, collisionRect, columns, task.start);
  if (!next) {
    return undefined;
  }
  event.preventDefault();
  return next;
};

export function landingOf({ collisions }: Pick<DragMoveEvent, "collisions">): Landing | null {
  const data = collisions?.[0]?.data;
  if (!data) {
    return null;
  }
  return { ...(data.droppableContainer.data.current as DropTarget), minutes: data.minutes };
}

/**
 * What is read aloud while dragging. `say` gives the column and time that the next message is
 * about, or `null` as long as the block did not move: until then "opgenomen" is all there is.
 */
export function useAnnouncements() {
  const spoken = useRef<Landing | null>(null);
  const announcements = useMemo<Announcements>(() => {
    const numberOf = (active: { data: { current?: unknown } }) =>
      formatTaskNumber((active.data.current as DraggedTask).number);
    const position = () =>
      spoken.current
        ? MOVE_MESSAGES.over(formatClock(spoken.current.minutes), spoken.current.label)
        : undefined;
    return {
      onDragStart: ({ active }) => {
        const task = active.data.current as DraggedTask;
        return MOVE_MESSAGES.pickedUpForDrag(
          numberOf(active),
          formatClock(task.start),
          task.from?.technicianName ?? MOVE_MESSAGES.unplannedPlace,
        );
      },
      onDragMove: position,
      onDragOver: position,
      onDragEnd: ({ active }) =>
        spoken.current
          ? MOVE_MESSAGES.dropped(numberOf(active), formatClock(spoken.current.minutes))
          : MOVE_MESSAGES.cancelled(numberOf(active)),
      onDragCancel: ({ active }) => MOVE_MESSAGES.cancelled(numberOf(active)),
    };
  }, []);
  const say = useCallback((landing: Landing | null) => {
    spoken.current = landing;
  }, []);
  return { announcements, say };
}
