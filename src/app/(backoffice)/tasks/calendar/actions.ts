"use server";

import { revalidatePath } from "next/cache";

import { getDb, type Database } from "@/db/client";
import { recordAccessDenied, recordAuditEvent } from "@/lib/audit";
import { authFailureMessage } from "@/lib/auth/action-errors";
import { LOGIN_MESSAGES } from "@/lib/auth/messages";
import { AuthError, requireRole, type CurrentUser } from "@/lib/auth/session";
import { describeError } from "@/lib/describe-error";
import { shortDay } from "@/lib/planning/block-text";
import type { MoveTaskState } from "@/lib/planning/drag";
import {
  changeDayStart,
  type DayStartChange,
  type DayStartOutcome,
} from "@/lib/planning/day-starts";
import { DAY_START_MESSAGES, DEPOT_SETTINGS_MESSAGES, MOVE_MESSAGES } from "@/lib/planning/labels";
import { moveTaskInTransaction, type MoveTaskOutcome } from "@/lib/planning/move";
import { formatTaskNumber } from "@/lib/tasks/labels";
import { TASK_ACTION_MESSAGES } from "@/lib/tasks/messages";
import { brusselsDayKey } from "@/lib/time/format";
import { parseDayStartForm, parseDayStartTarget } from "@/lib/validation/day-start-form";
import { TASK_MESSAGES } from "@/lib/validation/messages";
import { parseMoveTaskForm, type MoveTaskData } from "@/lib/validation/move-task";

type DayStartResult =
  | { ok: true; message: string }
  | {
      ok: false;
      fieldError?: string;
      formError?: string;
      /** The technician changed meanwhile: the dialog offers a button that reloads the page. */
      reload?: boolean;
    };

/** State of the dialog "Startuur voor één dag"; `null` before the first answer. */
export type DayStartState = DayStartResult | null;

const UNKNOWN: DayStartResult = {
  ok: false,
  formError: DEPOT_SETTINGS_MESSAGES.changed,
  reload: true,
};

/** The answer to a caller who is not allowed. */
function refusal(error: AuthError): DayStartResult {
  return { ok: false, formError: authFailureMessage(error) };
}

function auditEventOf(actorId: string, technicianId: string) {
  return {
    action: "technician_start_time_updated",
    outcome: "success",
    actorId,
    objectId: technicianId,
    details: { scope: "day" },
  } as const;
}

/**
 * Writes the change and, when something changed, its audit event (`record`) in one transaction,
 * and answers in words.
 */
async function save(
  actorId: string,
  change: DayStartChange,
  record: (tx: Pick<Database, "insert">) => Promise<void>,
): Promise<DayStartResult> {
  let outcome: DayStartOutcome;
  try {
    outcome = await getDb().transaction(async (tx) => {
      const result = await changeDayStart(tx, actorId, change);
      if (result.kind === "saved" && result.changed) {
        await record(tx);
      }
      return result;
    });
  } catch (error) {
    console.error("Saving the start time of a day failed:", describeError(error));
    return { ok: false, formError: LOGIN_MESSAGES.technicalProblem };
  }
  if (outcome.kind === "unavailable") {
    return UNKNOWN;
  }

  revalidatePath("/tasks/calendar");
  revalidatePath("/tasks/calendar/settings");
  const { fullName, defaultStartTime } = outcome;
  const day = shortDay(change.day);
  return {
    ok: true,
    message:
      change.startTime === null
        ? DAY_START_MESSAGES.restored(fullName, day, defaultStartTime)
        : DAY_START_MESSAGES.saved(fullName, day, change.startTime),
  };
}

/** Another start time for one technician on one day (B8, US-27). */
export async function setDayStartTime(
  _previous: DayStartState,
  formData: FormData,
): Promise<DayStartState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "setDayStartTime",
        requiredRole: "backoffice",
      });
      return refusal(error);
    }
    throw error;
  }

  const parsed = parseDayStartForm(formData);
  if (parsed.kind === "unknown-form") {
    return UNKNOWN;
  }
  if (parsed.kind === "invalid") {
    return { ok: false, fieldError: parsed.fieldError };
  }
  return save(actor.id, parsed.data, (tx) =>
    recordAuditEvent(tx, auditEventOf(actor.id, parsed.data.technicianId)),
  );
}

/** "Terug naar standaard": the day has no start time of its own any more. */
export async function clearDayStartTime(
  _previous: DayStartState,
  formData: FormData,
): Promise<DayStartState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "clearDayStartTime",
        requiredRole: "backoffice",
      });
      return refusal(error);
    }
    throw error;
  }

  const parsed = parseDayStartTarget(formData);
  if (parsed.kind !== "ok") {
    return UNKNOWN;
  }
  return save(actor.id, { ...parsed.data, startTime: null }, (tx) =>
    recordAuditEvent(tx, auditEventOf(actor.id, parsed.data.technicianId)),
  );
}

const TASK_CHANGED: MoveTaskState = {
  ok: false,
  message: TASK_ACTION_MESSAGES.changed,
  reload: true,
};

/** The words of a refused move (design B8, table "Weigeringen"). */
function moveRefusal(
  outcome: Exclude<MoveTaskOutcome, { kind: "moved" | "unchanged" }>,
): MoveTaskState {
  switch (outcome.kind) {
    case "changed":
    case "refused":
      return TASK_CHANGED;
    case "locked": {
      const task = formatTaskNumber(outcome.number);
      return outcome.status === "picked_up"
        ? {
            ok: false,
            message: MOVE_MESSAGES.pickedUp(task, outcome.technicianName),
            taskNumber: outcome.number,
          }
        : { ok: false, message: MOVE_MESSAGES.finished(task) };
    }
    case "assignee-not-found":
      return { ok: false, message: TASK_MESSAGES.assigneeInvalid };
    case "assignee-inactive":
      return { ok: false, message: TASK_ACTION_MESSAGES.assigneeInactive(outcome.fullName) };
    case "assignee-invited":
      return { ok: false, message: TASK_ACTION_MESSAGES.assigneeInvited(outcome.fullName) };
  }
}

/** The confirmation of a move, and what "Ongedaan maken" has to send. */
function movedState(
  data: MoveTaskData,
  outcome: Extract<MoveTaskOutcome, { kind: "moved" }>,
): MoveTaskState {
  const task = formatTaskNumber(outcome.number);
  const { technicianName, fromStatus } = outcome;
  if (technicianName === null) {
    return { ok: true, message: MOVE_MESSAGES.unassigned(task), undo: null };
  }
  const day = shortDay(data.scheduledDate);
  const sentence =
    fromStatus === "open"
      ? MOVE_MESSAGES.assigned(task, technicianName, day, data.startTime)
      : MOVE_MESSAGES.moved(task, day, data.startTime, technicianName);
  const today = data.scheduledDate === brusselsDayKey(new Date());
  return {
    ok: true,
    message: today ? `${sentence} ${MOVE_MESSAGES.today(technicianName)}` : sentence,
    undo:
      data.source === "undo"
        ? null
        : { number: outcome.number, version: outcome.version, ...outcome.previous, source: "undo" },
  };
}

/**
 * Moves a task on the calendar, by dragging or by "Ongedaan maken" (B8, US-19, US-20,
 * US-17 AC-2). The audit event is written in the same transaction, and only when something
 * changed (US-21 AC-1, AC-3).
 */
export async function moveTask(
  _previous: MoveTaskState,
  formData: FormData,
): Promise<MoveTaskState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "moveTask",
        requiredRole: "backoffice",
      });
      return { ok: false, message: authFailureMessage(error) };
    }
    throw error;
  }

  const data = parseMoveTaskForm(formData);
  if (!data) {
    return TASK_CHANGED;
  }

  let outcome: MoveTaskOutcome;
  try {
    outcome = await getDb().transaction(async (tx) => {
      const result = await moveTaskInTransaction(tx, {
        actor: { id: actor.id, role: actor.role, isActive: true },
        data,
      });
      if (result.kind === "moved") {
        await recordAuditEvent(tx, {
          action: "task_moved",
          outcome: "success",
          actorId: actor.id,
          objectId: result.id,
          details: {
            changed_fields: result.changedFields,
            source: data.source,
            from_status: result.fromStatus,
            to_status: result.status,
          },
        });
      }
      return result;
    });
  } catch (error) {
    console.error("Moving a task failed:", describeError(error));
    return { ok: false, message: LOGIN_MESSAGES.technicalProblem };
  }
  if (outcome.kind === "unchanged") {
    return null;
  }
  if (outcome.kind !== "moved") {
    return moveRefusal(outcome);
  }

  revalidatePath("/tasks/calendar");
  revalidatePath("/tasks");
  revalidatePath(`/tasks/${outcome.number}`);
  revalidatePath("/my-tasks");
  revalidatePath(`/my-tasks/${outcome.number}`);
  return movedState(data, outcome);
}
