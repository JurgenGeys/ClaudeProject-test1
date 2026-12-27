"use client";

import { useDraggable } from "@dnd-kit/core";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import { isLocked } from "@/lib/planning/block-text";
import type { DraggedTask } from "@/lib/planning/drag";
import { cn } from "@/lib/utils";

import { useBoard } from "./calendar-board";

const DRAG_DISTANCE = 5;

/**
 * A task that can be dragged: the link to its page (a click or Enter opens it, US-15 AC-6). A
 * picked up or finished task does not move; trying says why (US-19 AC-3).
 */
export function DraggableTask({
  task,
  href,
  className,
  children,
}: {
  task: DraggedTask;
  href: string;
  className: string;
  children: ReactNode;
}) {
  const { pending, refuse, takeFocus } = useBoard();
  const locked = isLocked(task.status);
  const { setNodeRef, listeners, attributes } = useDraggable({
    id: `task-${task.number}`,
    data: task,
    disabled: locked || pending !== null,
  });
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const link = useRef<HTMLAnchorElement | null>(null);
  /** Where the mouse button went down on a locked task, and whether it was dragged since. */
  const press = useRef<{ x: number; y: number; refused: boolean } | null>(null);

  useEffect(() => {
    if (takeFocus(task)) {
      link.current?.focus();
    }
  });

  const lockedHandlers = {
    onKeyDown: (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        refuse(task);
      }
    },
    onPointerDown: (event: PointerEvent) => {
      press.current = { x: event.clientX, y: event.clientY, refused: false };
    },
    onPointerMove: (event: PointerEvent) => {
      const down = press.current;
      // A finger that scrolls is no attempt to drag.
      if (event.pointerType !== "mouse" || event.buttons !== 1 || !down || down.refused) {
        return;
      }
      if (Math.hypot(event.clientX - down.x, event.clientY - down.y) >= DRAG_DISTANCE) {
        down.refused = true;
        refuse(task);
      }
    },
    onClick: (event: { preventDefault: () => void }) => {
      if (press.current?.refused) {
        event.preventDefault();
        press.current = null;
      }
    },
  };

  return (
    <Link
      ref={(node) => {
        link.current = node;
        setNodeRef(node);
      }}
      href={href}
      // The browser's own dragging of a link would take over.
      draggable={false}
      aria-describedby={hydrated && !locked ? attributes["aria-describedby"] : undefined}
      className={cn(className, pending?.task.number === task.number && "opacity-40")}
      {...(locked ? lockedHandlers : listeners)}
    >
      {children}
    </Link>
  );
}
