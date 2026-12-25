import { startTransition, useOptimistic, useState } from "react";

import { LOGIN_MESSAGES } from "@/lib/auth/messages";
import {
  moveTaskFormData,
  type DraggedTask,
  type Landing,
  type MoveTaskState,
} from "@/lib/planning/drag";
import type { MoveTaskData } from "@/lib/validation/move-task";

import { moveTask } from "./actions";

/** A move that is being saved: the block is shown where it was dropped. */
export type PendingMove = { task: DraggedTask; landing: Landing };

/**
 * Saves moves: the answer of the server for the message, and the move that is under way. The
 * optimistic value goes away by itself when the transition ends, together with the arrival of
 * the new calendar.
 */
export function useMoveTask(onRefused: () => void) {
  const [result, setResult] = useState<MoveTaskState>(null);
  const [pending, setPending] = useOptimistic<PendingMove | null>(null);

  function save(move: MoveTaskData, optimistic: PendingMove | null) {
    setResult(null);
    startTransition(async () => {
      setPending(optimistic);
      let answer: MoveTaskState;
      try {
        answer = await moveTask(null, moveTaskFormData(move));
      } catch {
        answer = { ok: false, message: LOGIN_MESSAGES.technicalProblem };
      }
      if (!answer?.ok) {
        onRefused();
      }
      startTransition(() => setResult(answer));
    });
  }

  return { result, setResult, pending, save };
}
