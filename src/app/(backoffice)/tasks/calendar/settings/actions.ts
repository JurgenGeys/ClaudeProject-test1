"use server";

import { revalidatePath } from "next/cache";

import { getDb } from "@/db/client";
import { recordAccessDenied, recordAuditEvent, recordAuditEvents } from "@/lib/audit";
import { authFailureMessage } from "@/lib/auth/action-errors";
import { LOGIN_MESSAGES } from "@/lib/auth/messages";
import { AuthError, requireRole, type CurrentUser } from "@/lib/auth/session";
import { describeError } from "@/lib/describe-error";
import { saveDepotFields, type SaveDepotOutcome } from "@/lib/planning/depot";
import { DEPOT_SETTINGS_MESSAGES } from "@/lib/planning/labels";
import { updateStartTimes } from "@/lib/planning/start-times";
import {
  depotVersionOf,
  parseDepotForm,
  readDepotForm,
  type DepotFieldErrors,
} from "@/lib/validation/depot-form";
import { parseStartTimesForm, type StartTimeFieldErrors } from "@/lib/validation/start-times-form";

/** Result of an action of B9. The page stays; after a save it shows the saved values again. */
export type SettingsFormState<Errors> =
  | null
  | { ok: true; message: string }
  | {
      ok: false;
      fieldErrors: Errors;
      /** A problem that does not belong to one field. */
      formError?: string;
      /** The settings changed meanwhile: the form offers a button that reloads the page. */
      reload?: boolean;
    };

export type DepotFormState = SettingsFormState<DepotFieldErrors>;
export type StartTimesFormState = SettingsFormState<StartTimeFieldErrors>;

function refused(formError: string, reload = false) {
  return { ok: false as const, fieldErrors: {}, formError, ...(reload ? { reload } : {}) };
}

const SETTINGS_PATH = "/tasks/calendar/settings";

/**
 * Saves the address of the depot (B9). `requireRole("backoffice")` first, then Zod, then the
 * write and its audit event in one transaction. The address is not looked up on a map: there is
 * no routing service yet (BT-K08).
 */
export async function saveDepot(
  _previous: DepotFormState,
  formData: FormData,
): Promise<DepotFormState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "saveDepot",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }

  const raw = readDepotForm(formData);
  const version = depotVersionOf(raw);
  if (version === undefined) {
    return refused(DEPOT_SETTINGS_MESSAGES.changed, true);
  }
  const parsed = parseDepotForm(raw);
  if (!parsed.ok) {
    return { ok: false, fieldErrors: parsed.fieldErrors };
  }

  let outcome: SaveDepotOutcome;
  try {
    outcome = await getDb().transaction(async (tx) => {
      const result = await saveDepotFields(tx, actor.id, version, parsed.data);
      if (result.kind === "saved") {
        await recordAuditEvent(tx, {
          action: "depot_updated",
          outcome: "success",
          actorId: actor.id,
          details: { changed_fields: result.changedFields },
        });
      }
      return result;
    });
  } catch (error) {
    console.error("Saving the depot failed:", describeError(error));
    return refused(LOGIN_MESSAGES.technicalProblem);
  }
  if (outcome.kind === "changed") {
    return refused(DEPOT_SETTINGS_MESSAGES.changed, true);
  }

  revalidatePath(SETTINGS_PATH);
  return { ok: true, message: DEPOT_SETTINGS_MESSAGES.depotSaved };
}

/**
 * Saves the default start times of the technicians (B9, US-27), all changed rows or none. One
 * audit event per changed technician, in the same transaction.
 */
export async function saveTechnicianStartTimes(
  _previous: StartTimesFormState,
  formData: FormData,
): Promise<StartTimesFormState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "saveTechnicianStartTimes",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }

  const parsed = parseStartTimesForm(formData);
  if (parsed.kind === "unknown-form") {
    return refused(DEPOT_SETTINGS_MESSAGES.changed, true);
  }
  if (parsed.kind === "invalid") {
    return { ok: false, fieldErrors: parsed.fieldErrors };
  }

  let saved: boolean;
  try {
    saved = await getDb().transaction(async (tx) => {
      const updated = await updateStartTimes(tx, parsed.changes);
      if (updated && parsed.changes.length > 0) {
        await recordAuditEvents(
          tx,
          parsed.changes.map((change) => ({
            action: "technician_start_time_updated",
            outcome: "success",
            actorId: actor.id,
            objectId: change.technicianId,
            details: { scope: "default" },
          })),
        );
      }
      return updated;
    });
  } catch (error) {
    console.error("Saving the start times failed:", describeError(error));
    return refused(LOGIN_MESSAGES.technicalProblem);
  }
  if (!saved) {
    return refused(DEPOT_SETTINGS_MESSAGES.changed, true);
  }

  revalidatePath(SETTINGS_PATH);
  return { ok: true, message: DEPOT_SETTINGS_MESSAGES.startTimesSaved(parsed.changes.length) };
}
