"use server";

import { revalidatePath } from "next/cache";

import { getDb, type Database } from "@/db/client";
import { recordAccessDenied, recordAuditEvent } from "@/lib/audit";
import { authFailureMessage } from "@/lib/auth/action-errors";
import { LOGIN_MESSAGES } from "@/lib/auth/messages";
import { AuthError, requireRole, type CurrentUser } from "@/lib/auth/session";
import { describeError } from "@/lib/describe-error";
import { shortDay } from "@/lib/planning/block-text";
import {
  changeDayStart,
  type DayStartChange,
  type DayStartOutcome,
} from "@/lib/planning/day-starts";
import { DAY_START_MESSAGES, DEPOT_SETTINGS_MESSAGES } from "@/lib/planning/labels";
import { parseDayStartForm, parseDayStartTarget } from "@/lib/validation/day-start-form";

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
