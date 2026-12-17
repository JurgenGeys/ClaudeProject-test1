"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getDb } from "@/db/client";
import {
  recordAccessDenied,
  recordAuditEvent,
  recordAuditEvents,
  type AuditEvent,
} from "@/lib/audit";
import { authFailureMessage } from "@/lib/auth/action-errors";
import { LOGIN_MESSAGES } from "@/lib/auth/messages";
import { AuthError, requireRole, type CurrentUser } from "@/lib/auth/session";
import { correctHoursInTransaction, type CorrectHoursOutcome } from "@/lib/tasks/correct-hours";
import { createTaskInTransaction, type CreateTaskOutcome } from "@/lib/tasks/create";
import { CORRECT_HOURS_MESSAGES, TASK_ACTION_MESSAGES } from "@/lib/tasks/messages";
import { fieldErrorsOf } from "@/lib/tasks/refusals";
import { taskStatusLabel } from "@/lib/tasks/labels";
import { resetTaskInTransaction, type ResetTaskOutcome } from "@/lib/tasks/reset";
import { updateTaskInTransaction, type UpdateTaskOutcome } from "@/lib/tasks/update";
import {
  parseCorrectHoursForm,
  type CorrectHoursFieldErrors,
} from "@/lib/validation/hours-correction";
import { parseResetTaskForm, type ResetTaskFieldErrors } from "@/lib/validation/reset-task";
import { parseUpdateTask, readUpdateTaskForm } from "@/lib/validation/update-task";
import {
  parseCreateTask,
  readCreateTaskForm,
  type CreateTaskFieldErrors,
} from "@/lib/validation/create-task";
import { describeError } from "@/lib/describe-error";

/**
 * Result of `createTask` and `updateTask` when the task was not saved. A saved task redirects
 * instead, so there is no success state. The form keeps what was typed itself; nothing is
 * echoed back.
 */
export type TaskFormState = null | {
  ok: false;
  fieldErrors: CreateTaskFieldErrors;
  /** A problem that does not belong to one field (technical problem, no access). */
  formError?: string;
  /** The task changed meanwhile: the form offers a button that reloads the page. */
  reload?: boolean;
};

const TASKS_PATH = "/tasks";
const NEW_TASK_PATH = "/tasks/new";

function refused(formError: string, reload = false): TaskFormState {
  return { ok: false, fieldErrors: {}, formError, ...(reload ? { reload } : {}) };
}

/** Turns what the transaction refused into the message under the right field (design B2). */
function refusal(outcome: Parameters<typeof fieldErrorsOf>[0]): TaskFormState {
  const fieldErrors = fieldErrorsOf(outcome);
  // Without a field it is the actor who was refused: he is a signed-in, active backoffice
  // user, so this is not expected.
  return fieldErrors ? { ok: false, fieldErrors } : refused(LOGIN_MESSAGES.technicalProblem);
}

/**
 * Saves a new task (design B2; BT-08). Order of the steps:
 * 1. `requireRole("backoffice")`;
 * 2. Zod validation on the server: the task with `taskSchema`, a new customer with
 *    `customerSchema` (`parseCreateTask`);
 * 3. one transaction (`createTaskInTransaction`): the technician is read with `FOR SHARE` and
 *    checked, the transition (`createTask`: new to Open or Toegewezen) is checked, then the
 *    new customer and the task are saved. The task number comes from the database;
 * 4. after a refusal the message goes under the field it belongs to. When the technician was
 *    switched off in the meantime, the page is refreshed so the list no longer offers him;
 * 5. after a save the user continues to the task page (B3) with "Taak #1051 bewaard.".
 */
export async function createTask(
  _previous: TaskFormState,
  formData: FormData,
): Promise<TaskFormState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "createTask",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }

  const parsed = parseCreateTask(readCreateTaskForm(formData));
  if (!parsed.ok) {
    return { ok: false, fieldErrors: parsed.fieldErrors };
  }

  let outcome: CreateTaskOutcome;
  try {
    // The events are written in the same transaction as the task: no saved task without them.
    outcome = await getDb().transaction(async (tx) => {
      const result = await createTaskInTransaction(tx, {
        actor: { id: actor.id, role: actor.role, isActive: true },
        data: parsed.data,
      });
      if (result.kind === "created") {
        const events: AuditEvent[] = [];
        if (result.customerCreated) {
          events.push({
            action: "customer_created",
            outcome: "success",
            actorId: actor.id,
            objectId: result.customerId,
          });
        }
        events.push({
          action: "task_created",
          outcome: "success",
          actorId: actor.id,
          objectId: result.id,
          details: { customer_created: result.customerCreated },
        });
        await recordAuditEvents(tx, events);
      }
      return result;
    });
  } catch (error) {
    console.error("Saving a task failed:", describeError(error));
    return refused(LOGIN_MESSAGES.technicalProblem);
  }

  if (outcome.kind !== "created") {
    if (outcome.kind === "assignee-inactive" || outcome.kind === "assignee-invited") {
      // Refresh the choice list of the form: the technician must not be offered any more.
      revalidatePath(NEW_TASK_PATH);
    }
    return refusal(outcome);
  }

  revalidatePath(TASKS_PATH);
  // `redirect()` throws, so it stays outside the try/catch above.
  redirect(`${TASKS_PATH}/${outcome.number}?saved=1`);
}

/**
 * Saves the changes to a task (design B2 in edit mode; BT-10). Order of the steps:
 * 1. `requireRole("backoffice")`;
 * 2. Zod validation on the server (`parseUpdateTask`): the fields of the task, the task number
 *    and the version the form was opened with. A form without a valid number or version is
 *    answered like a task that changed: reload;
 * 3. one transaction (`updateTaskInTransaction`): lock the task, check the status and the
 *    version again, check the technician under `FOR SHARE`, then the conditional update;
 * 4. a refusal gives a message under the field it belongs to, or a message for the whole
 *    form (the task changed, is not editable or does not exist);
 * 5. after a save the user continues to B3 with "Taak #1043 bewaard.".
 */
export async function updateTask(
  _previous: TaskFormState,
  formData: FormData,
): Promise<TaskFormState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "updateTask",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }

  const parsed = parseUpdateTask(readUpdateTaskForm(formData));
  if (!parsed.ok) {
    return parsed.reason === "stale"
      ? refused(TASK_ACTION_MESSAGES.changed, true)
      : { ok: false, fieldErrors: parsed.fieldErrors };
  }
  const { number } = parsed.data;

  let outcome: UpdateTaskOutcome;
  try {
    outcome = await getDb().transaction(async (tx) => {
      const result = await updateTaskInTransaction(tx, {
        actor: { id: actor.id, role: actor.role, isActive: true },
        data: parsed.data,
      });
      if (result.kind === "updated") {
        const events: AuditEvent[] = [];
        if (result.customerCreated) {
          events.push({
            action: "customer_created",
            outcome: "success",
            actorId: actor.id,
            objectId: result.customerId,
          });
        }
        events.push({
          action: "task_updated",
          outcome: "success",
          actorId: actor.id,
          objectId: result.id,
          details: { changed_fields: result.changedFields },
        });
        await recordAuditEvents(tx, events);
      }
      return result;
    });
  } catch (error) {
    console.error("Saving a task failed:", describeError(error));
    return refused(LOGIN_MESSAGES.technicalProblem);
  }

  switch (outcome.kind) {
    case "updated":
      break;
    case "not-found":
      return refused(TASK_ACTION_MESSAGES.taskNotFound);
    case "not-editable":
      return refused(
        TASK_ACTION_MESSAGES.notEditable(taskStatusLabel(outcome.status).toLowerCase()),
        true,
      );
    case "changed":
      return refused(TASK_ACTION_MESSAGES.changed, true);
    case "assignee-locked":
      return refused(TASK_ACTION_MESSAGES.assigneeLocked);
    default:
      if (outcome.kind === "assignee-inactive" || outcome.kind === "assignee-invited") {
        // Refresh the choice list of the form: the technician must not be offered any more.
        revalidatePath(`${TASKS_PATH}/${number}/edit`);
      }
      return refusal(outcome);
  }

  revalidatePath(TASKS_PATH);
  revalidatePath(`${TASKS_PATH}/${number}`);
  redirect(`${TASKS_PATH}/${number}?saved=1`);
}

/**
 * Result of `resetTask` when the task was not reset. A reset task redirects instead. Nothing is echoed
 * back: the dialog sends its form by hand (not with `action=`), so React does not clear it and
 * a refused dialog keeps what was chosen.
 */
export type ResetTaskState = null | {
  ok: false;
  fieldErrors: ResetTaskFieldErrors;
  /** A problem that does not belong to one field (technical problem, no access, changed). */
  formError?: string;
  /** The task changed meanwhile: the dialog offers a button that reloads the page. */
  reload?: boolean;
};

/**
 * Puts an Opgepikt task back to Toegewezen (design B3 "Terugzetten"; BT-14). Order of the steps:
 * 1. `requireRole("backoffice")`;
 * 2. Zod validation on the server (`parseResetTaskForm`): the task number, the version of the
 *    page, the technician, the date and the start time. The status, `picked_up_at` and the user
 *    are never read from the form. A form without a valid number or version is answered like a
 *    task that changed: reload;
 * 3. one transaction (`resetTaskInTransaction`): lock the task, check the status and version
 *    again, check the technician under `FOR SHARE`, `checkTransition`, the conditional update;
 * 4. a refusal gives a message under the field it belongs to, or one for the whole dialog (the
 *    task changed or does not exist). A technician who finished or picked up meanwhile is
 *    told so by his own screens (BT-12, BT-13);
 * 5. after a reset the user continues to B3 with "Taak teruggezet. ...".
 */
export async function resetTask(
  _previous: ResetTaskState,
  formData: FormData,
): Promise<ResetTaskState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "resetTask",
        requiredRole: "backoffice",
      });
      return { ok: false, fieldErrors: {}, formError: authFailureMessage(error) };
    }
    throw error;
  }

  const parsed = parseResetTaskForm(formData);
  if (!parsed.ok) {
    return parsed.reason === "stale"
      ? { ok: false, fieldErrors: {}, formError: TASK_ACTION_MESSAGES.changed, reload: true }
      : { ok: false, fieldErrors: parsed.fieldErrors };
  }
  const { number } = parsed.data;

  let outcome: ResetTaskOutcome;
  try {
    outcome = await getDb().transaction(async (tx) => {
      const result = await resetTaskInTransaction(tx, {
        // `requireRole` only returns an active user; the transaction does not read his profile again.
        actor: { id: actor.id, role: actor.role, isActive: true },
        data: parsed.data,
      });
      if (result.kind === "reset") {
        await recordAuditEvent(tx, {
          action: "task_reset",
          outcome: "success",
          actorId: actor.id,
          objectId: result.id,
          // Only an Opgepikt task can be reset, and it becomes Toegewezen.
          details: { from_status: "picked_up", to_status: "assigned" },
        });
      }
      return result;
    });
  } catch (error) {
    console.error("Resetting a task failed:", describeError(error));
    return { ok: false, fieldErrors: {}, formError: LOGIN_MESSAGES.technicalProblem };
  }

  switch (outcome.kind) {
    case "reset":
      break;
    case "not-found":
      return { ok: false, fieldErrors: {}, formError: TASK_ACTION_MESSAGES.taskNotFound };
    case "changed":
      return { ok: false, fieldErrors: {}, formError: TASK_ACTION_MESSAGES.changed, reload: true };
    default: {
      if (outcome.kind === "assignee-inactive" || outcome.kind === "assignee-invited") {
        // Refresh the choice list of the dialog: the technician must not be offered any more.
        revalidatePath(`${TASKS_PATH}/${number}`);
      }
      const fieldErrors = fieldErrorsOf(outcome);
      // Without a field it is the actor who was refused: he is a signed-in, active backoffice
      // user, so this is not expected.
      return fieldErrors
        ? { ok: false, fieldErrors }
        : { ok: false, fieldErrors: {}, formError: LOGIN_MESSAGES.technicalProblem };
    }
  }

  revalidatePath(TASKS_PATH);
  revalidatePath(`${TASKS_PATH}/${number}`);
  // The technician sees the task as Toegewezen again, with the new date.
  revalidatePath("/my-tasks");
  revalidatePath(`/my-tasks/${number}`);
  // `redirect()` throws, so it stays outside the try/catch above.
  redirect(`${TASKS_PATH}/${number}?reset=1`);
}

/**
 * Result of `correctHours` when the hours were not corrected. A saved correction redirects
 * instead. Nothing is echoed back: the dialog sends its form by hand, so a refused dialog keeps
 * what was typed.
 */
export type CorrectHoursState = null | {
  ok: false;
  fieldErrors: CorrectHoursFieldErrors;
  /** A problem that does not belong to one field (technical problem, no access, changed). */
  formError?: string;
  /** The task changed meanwhile: the dialog offers a button that reloads the page. */
  reload?: boolean;
};

/**
 * Corrects the hours of an Afgewerkt task (design B3 "Uren corrigeren"; BT-15). Order of the steps:
 * 1. `requireRole("backoffice")`;
 * 2. Zod validation on the server (`parseCorrectHoursForm`): task number, version of the page,
 *    new hours per quarter (at most 16u00) and a required reason. A form without a valid number
 *    or version is answered like a task that changed: reload;
 * 3. one transaction (`correctHoursInTransaction`): lock the task, check the status and version
 *    again, `checkTransition`, touch the task row (so `updated_at` moves, ADR-0003) and write
 *    the correction next to the original hours;
 * 4. a refusal gives a message under the field or for the whole dialog; a task that became
 *    Gefactureerd meanwhile says so and offers to reload;
 * 5. after a save the user continues to B3 with "Uren gecorrigeerd naar 1u30.".
 */
export async function correctHours(
  _previous: CorrectHoursState,
  formData: FormData,
): Promise<CorrectHoursState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "correctHours",
        requiredRole: "backoffice",
      });
      return { ok: false, fieldErrors: {}, formError: authFailureMessage(error) };
    }
    throw error;
  }

  const parsed = parseCorrectHoursForm(formData);
  if (!parsed.ok) {
    return parsed.reason === "stale"
      ? { ok: false, fieldErrors: {}, formError: TASK_ACTION_MESSAGES.changed, reload: true }
      : { ok: false, fieldErrors: parsed.fieldErrors };
  }
  const { number } = parsed.data;

  let outcome: CorrectHoursOutcome;
  try {
    outcome = await getDb().transaction(async (tx) => {
      const result = await correctHoursInTransaction(tx, {
        actor: { id: actor.id, role: actor.role, isActive: true },
        data: parsed.data,
      });
      if (result.kind === "corrected") {
        await recordAuditEvent(tx, {
          action: "hours_corrected",
          outcome: "success",
          actorId: actor.id,
          objectId: result.id,
          details: { from_minutes: result.fromMinutes, to_minutes: result.correctedMinutes },
        });
      }
      return result;
    });
  } catch (error) {
    console.error("Correcting hours failed:", describeError(error));
    return { ok: false, fieldErrors: {}, formError: LOGIN_MESSAGES.technicalProblem };
  }

  switch (outcome.kind) {
    case "corrected":
      break;
    case "not-found":
      return { ok: false, fieldErrors: {}, formError: TASK_ACTION_MESSAGES.taskNotFound };
    case "invoiced":
      return {
        ok: false,
        fieldErrors: {},
        formError: CORRECT_HOURS_MESSAGES.invoiced,
        reload: true,
      };
    case "changed":
      return { ok: false, fieldErrors: {}, formError: TASK_ACTION_MESSAGES.changed, reload: true };
    case "refused":
      // The actor is a signed-in, active backoffice user and the input was validated: not
      // expected. Log only the reason (a code), never form data.
      console.error("Correcting hours was refused:", outcome.reason);
      return { ok: false, fieldErrors: {}, formError: LOGIN_MESSAGES.technicalProblem };
  }

  revalidatePath(TASKS_PATH);
  revalidatePath(`${TASKS_PATH}/${number}`);
  // `redirect()` throws, so it stays outside the try/catch above.
  redirect(`${TASKS_PATH}/${number}?corrected=1`);
}
