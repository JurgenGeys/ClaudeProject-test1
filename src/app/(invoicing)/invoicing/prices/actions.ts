"use server";

import { revalidatePath } from "next/cache";

import { getDb } from "@/db/client";
import { recordAccessDenied, recordAuditEvent, type AuditDb } from "@/lib/audit";
import { authFailureMessage } from "@/lib/auth/action-errors";
import { LOGIN_MESSAGES } from "@/lib/auth/messages";
import { AuthError, requireRole, type CurrentUser } from "@/lib/auth/session";
import { describeError } from "@/lib/describe-error";
import { PRICE_LIST_MESSAGES } from "@/lib/invoicing/messages";
import {
  insertMaterial,
  insertPriceVersion,
  setMaterialActive,
  updateMaterialFields,
} from "@/lib/invoicing/price-list-save";
import {
  parseMaterialChange,
  parseNewMaterial,
  parseNewPrice,
  priceItemIdOf,
  priceItemVersionOf,
  type PriceFieldErrors,
} from "@/lib/validation/price-list";

/** Result of an action of the price list; the dialog stays open unless it is `ok`. */
export type PriceActionState =
  | null
  | { ok: true; message: string }
  | {
      ok: false;
      fieldErrors: PriceFieldErrors;
      formError?: string;
      /** The list changed meanwhile: the dialog offers to reload the page. */
      reload?: boolean;
      /** An hourly rate of € 0,00 is only saved after this question (US-62 AC-9). */
      confirmZero?: boolean;
    };

type Failure = Extract<PriceActionState, { ok: false }>;

const PAGE = "/invoicing/prices";

function refused(formError: string, reload = false): Failure {
  return { ok: false, fieldErrors: {}, formError, ...(reload ? { reload } : {}) };
}

const invalid = (fieldErrors: PriceFieldErrors): Failure => ({ ok: false, fieldErrors });
const changed = () => refused(PRICE_LIST_MESSAGES.changed, true);
const notFound = () => refused(PRICE_LIST_MESSAGES.notFound);

/** Only the kind of error reaches the server log and nothing of it the screen. */
function failed(error: unknown): Failure {
  console.error("Saving the price list failed:", describeError(error));
  return refused(LOGIN_MESSAGES.technicalProblem);
}

function saved(message: string): PriceActionState {
  revalidatePath(PAGE);
  return { ok: true, message };
}

/** "Uurtarief wijzigen" and "Prijs wijzigen": adds a price version with "geldig vanaf". */
export async function savePriceVersion(
  _previous: PriceActionState,
  formData: FormData,
): Promise<PriceActionState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "savePriceVersion",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }
  const id = priceItemIdOf(formData);
  if (id === null) {
    return notFound();
  }
  const parsed = parseNewPrice(formData);
  if (!parsed.ok) {
    return invalid(parsed.fieldErrors);
  }
  const form = {
    version: priceItemVersionOf(formData),
    zeroConfirmed: formData.get("confirmZero") === "1",
  };
  try {
    const outcome = await getDb().transaction(async (tx) => {
      const result = await insertPriceVersion(tx, actor.id, id, parsed.data, form);
      if (result.kind === "saved") {
        const event = { outcome: "success", actorId: actor.id, objectId: id } as const;
        await recordAuditEvent(tx, { action: "price_changed", ...event });
        if (result.articleCodeChanged) {
          await recordAuditEvent(tx, {
            action: "price_item_updated",
            ...event,
            details: { changed_fields: ["article_code"] },
          });
        }
      }
      return result;
    });
    switch (outcome.kind) {
      case "not-found":
        return notFound();
      case "changed":
        return changed();
      case "confirm-zero":
        return { ok: false, fieldErrors: {}, confirmZero: true };
      case "saved": {
        const message = outcome.isRate
          ? PRICE_LIST_MESSAGES.rateSaved
          : PRICE_LIST_MESSAGES.priceSaved;
        return saved(message(parsed.data.price, parsed.data.validFrom));
      }
    }
  } catch (error) {
    return failed(error);
  }
}

/** "Materiaal toevoegen": the material and its first price. */
export async function createMaterial(
  _previous: PriceActionState,
  formData: FormData,
): Promise<PriceActionState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "createMaterial",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }
  const parsed = parseNewMaterial(formData);
  if (!parsed.ok) {
    return invalid(parsed.fieldErrors);
  }
  try {
    await getDb().transaction(async (tx) => {
      const id = await insertMaterial(tx, actor.id, parsed.data);
      await recordAuditEvent(tx, {
        action: "price_item_created",
        outcome: "success",
        actorId: actor.id,
        objectId: id,
      });
    });
  } catch (error) {
    return failed(error);
  }
  return saved(PRICE_LIST_MESSAGES.materialAdded);
}

/** "Materiaal bewerken": description and article code, never the unit or the price. */
export async function updateMaterial(
  _previous: PriceActionState,
  formData: FormData,
): Promise<PriceActionState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "updateMaterial",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }
  const id = priceItemIdOf(formData);
  if (id === null) {
    return notFound();
  }
  const version = priceItemVersionOf(formData);
  if (version === null) {
    return changed();
  }
  const parsed = parseMaterialChange(formData);
  if (!parsed.ok) {
    return invalid(parsed.fieldErrors);
  }
  try {
    const outcome = await getDb().transaction(async (tx) => {
      const result = await updateMaterialFields(tx, id, version, parsed.data);
      if (result.kind === "updated") {
        await recordAuditEvent(tx, {
          action: "price_item_updated",
          outcome: "success",
          actorId: actor.id,
          objectId: id,
          details: { changed_fields: result.changedFields },
        });
      }
      return result;
    });
    if (outcome.kind === "not-found") {
      return notFound();
    }
    if (outcome.kind === "changed") {
      return changed();
    }
  } catch (error) {
    return failed(error);
  }
  return saved(PRICE_LIST_MESSAGES.materialSaved);
}

/**
 * Switches a material off or on. The caller writes its own event of the audit log, in the same
 * transaction, so every action names what it logs (ADR-0007).
 */
async function switchMaterial(
  formData: FormData,
  isActive: boolean,
  record: (tx: AuditDb, id: string) => Promise<void>,
): Promise<PriceActionState> {
  const id = priceItemIdOf(formData);
  if (id === null) {
    return notFound();
  }
  try {
    const done = await getDb().transaction(async (tx) => {
      const result = await setMaterialActive(tx, id, isActive);
      if (result) {
        await record(tx, id);
      }
      return result;
    });
    if (!done) {
      return changed();
    }
  } catch (error) {
    return failed(error);
  }
  return saved(
    isActive ? PRICE_LIST_MESSAGES.materialReactivated : PRICE_LIST_MESSAGES.materialDeactivated,
  );
}

/** "Uitschakelen" (US-62 AC-3). The material and its prices stay. */
export async function deactivateMaterial(
  _previous: PriceActionState,
  formData: FormData,
): Promise<PriceActionState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "deactivateMaterial",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }
  return switchMaterial(formData, false, (tx, id) =>
    recordAuditEvent(tx, {
      action: "price_item_deactivated",
      outcome: "success",
      actorId: actor.id,
      objectId: id,
    }),
  );
}

/** "Inschakelen" on the tab of the switched-off materials (P-F2). */
export async function reactivateMaterial(
  _previous: PriceActionState,
  formData: FormData,
): Promise<PriceActionState> {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "reactivateMaterial",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }
  return switchMaterial(formData, true, (tx, id) =>
    recordAuditEvent(tx, {
      action: "price_item_reactivated",
      outcome: "success",
      actorId: actor.id,
      objectId: id,
    }),
  );
}
