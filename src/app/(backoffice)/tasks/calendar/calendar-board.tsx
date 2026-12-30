"use client";

import {
  DndContext,
  DragOverlay,
  useSensor,
  useSensors,
  type DragMoveEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";

import { formatClock } from "@/lib/planning/day-plan";
import {
  isSamePlace,
  PIXELS_PER_MINUTE,
  type DraggedTask,
  type Landing,
} from "@/lib/planning/drag";
import { MOVE_MESSAGES } from "@/lib/planning/labels";
import { formatTaskNumber } from "@/lib/tasks/labels";

import { arrowKeys, columnAndTime, landingOf, useAnnouncements } from "./dnd-callbacks";
import { FlushedKeyboardSensor, FlushedMouseSensor } from "./flushed-sensors";
import { MEASURING } from "./measure-ghost";
import { MoveNotice } from "./move-notice";
import { useMoveTask, type PendingMove } from "./use-move-task";

type Board = {
  /** The column and time under the dragged block, or `null`. */
  preview: Landing | null;
  pending: PendingMove | null;
  /** Says why a task cannot be dragged. */
  refuse: (task: DraggedTask) => void;
  /** Should this block take the focus, because it was just moved with the keyboard? */
  takeFocus: (task: DraggedTask) => boolean;
};

const BoardContext = createContext<Board | null>(null);

export function useBoard(): Board {
  const board = useContext(BoardContext);
  if (!board) {
    throw new Error("useBoard: there is no CalendarBoard around this component");
  }
  return board;
}

/** A click that ends a drag must not open the task. */
function swallowClick(): () => void {
  const swallow = (event: Event) => event.preventDefault();
  window.addEventListener("click", swallow, true);
  return () => setTimeout(() => window.removeEventListener("click", swallow, true));
}

function Ghost({ task, minutes }: { task: DraggedTask; minutes: number | null }) {
  return (
    <div
      className="w-52 cursor-grabbing overflow-hidden rounded-md border-2 border-primary bg-card px-1.5 text-xs leading-4 shadow-lg"
      style={{ height: task.duration * PIXELS_PER_MINUTE }}
    >
      <span className="block font-semibold tabular-nums">
        {formatTaskNumber(task.number)} · {formatClock(minutes ?? task.start)}
      </span>
      <span className="block truncate">{task.customerName}</span>
    </div>
  );
}

/**
 * The calendar with dragging (B8): around the grid and the list "Niet ingepland". A drop saves
 * the move at once; the block is shown in its new place while that runs and springs back when
 * the server refuses.
 */
export function CalendarBoard({ children }: { children: ReactNode }) {
  const [dragged, setDragged] = useState<DraggedTask | null>(null);
  const [preview, setPreview] = useState<Landing | null>(null);
  const landing = useRef<Landing | null>(null);
  /** Has the block moved since it was picked up? Until then "opgenomen" is all there is to say. */
  const hasMoved = useRef(false);
  const releaseClick = useRef<(() => void) | null>(null);
  const focusAfterMove = useRef<DraggedTask | null>(null);
  const { result, setResult, pending, save } = useMoveTask(() => {
    focusAfterMove.current = null;
  });

  const { announcements, say } = useAnnouncements();

  const sensors = useSensors(
    // A few pixels first, so that a click still opens the task.
    useSensor(FlushedMouseSensor, { activationConstraint: { distance: 5 } }),
    // Enter stays the key that opens the task (US-15 AC-6).
    useSensor(FlushedKeyboardSensor, {
      coordinateGetter: arrowKeys,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
      scrollBehavior: "auto",
    }),
  );

  function follow(event: DragMoveEvent) {
    hasMoved.current ||= event.delta.x !== 0 || event.delta.y !== 0;
    landing.current = landingOf(event);
    say(hasMoved.current ? landing.current : null);
    setPreview(landing.current);
  }

  function stop() {
    releaseClick.current?.();
    releaseClick.current = null;
    setDragged(null);
    setPreview(null);
  }

  function start({ active }: DragStartEvent) {
    releaseClick.current = swallowClick();
    landing.current = null;
    hasMoved.current = false;
    say(null);
    setResult(null);
    setDragged(active.data.current as DraggedTask);
  }

  function end({ activatorEvent }: { activatorEvent: Event }) {
    const task = dragged;
    const target = landing.current;
    stop();
    if (!task || !target || pending || isSamePlace(task, target)) {
      return;
    }
    focusAfterMove.current = activatorEvent instanceof KeyboardEvent ? task : null;
    save(
      {
        number: task.number,
        version: task.version,
        scheduledDate: target.day,
        startTime: formatClock(target.minutes),
        assigneeId: target.technicianId,
        source: "calendar",
      },
      { task, landing: target },
    );
  }

  const board: Board = {
    preview,
    pending,
    refuse: (task) => {
      const number = formatTaskNumber(task.number);
      setResult(
        task.status === "picked_up"
          ? {
              ok: false,
              message: MOVE_MESSAGES.pickedUp(number, task.from?.technicianName ?? ""),
              taskNumber: task.number,
            }
          : { ok: false, message: MOVE_MESSAGES.finished(number) },
      );
    },
    takeFocus: (task) => {
      const moved = focusAfterMove.current;
      if (moved?.number !== task.number || moved.version === task.version) {
        return false;
      }
      focusAfterMove.current = null;
      return true;
    },
  };

  return (
    <BoardContext.Provider value={board}>
      <DndContext
        // A fixed id, so that the server and the browser render the same ids.
        id="calendar-instructions"
        sensors={sensors}
        collisionDetection={columnAndTime}
        measuring={MEASURING}
        accessibility={{
          announcements,
          screenReaderInstructions: { draggable: MOVE_MESSAGES.instructions },
        }}
        onDragStart={start}
        onDragMove={follow}
        onDragOver={follow}
        onDragEnd={end}
        onDragCancel={stop}
      >
        {children}
        <DragOverlay dropAnimation={null}>
          {dragged ? <Ghost task={dragged} minutes={preview?.minutes ?? null} /> : null}
        </DragOverlay>
      </DndContext>
      {result ? (
        <MoveNotice
          result={result}
          onClose={() => setResult(null)}
          onUndo={(undo) => save(undo, null)}
        />
      ) : null}
    </BoardContext.Provider>
  );
}
