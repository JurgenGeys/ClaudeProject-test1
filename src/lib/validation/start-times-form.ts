import { z } from "@/lib/zod";

import { optionalField } from "./fields";
import { startTimeSchema } from "./start-time";

/**
 * The form of "Startuur per technieker" (B9): one `technicianId` per row, with the new value in
 * `start-<id>` and the value the page showed in `previous-<id>` (both `HH:MM`, or empty for
 * "not set"). The old value is the version of a start time, see `updateStartTimes`.
 */
export const startTimeField = (id: string) => `start-${id}`;
export const previousStartTimeField = (id: string) => `previous-${id}`;

/** Far above the size of a KMO; only refuses a forged form with endless rows. */
const MAX_ROWS = 200;

const technicianIdsSchema = z.array(z.uuid()).min(1).max(MAX_ROWS);
const previousSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
  .nullable();
const newValueSchema = optionalField(startTimeSchema);

export type StartTimeChange = {
  technicianId: string;
  previous: string | null;
  startTime: string | null;
};

/** `fieldErrors` uses the id of the technician as key. */
export type StartTimeFieldErrors = Record<string, string>;

export type StartTimesFormParse =
  | { kind: "ok"; changes: StartTimeChange[] }
  | { kind: "invalid"; fieldErrors: StartTimeFieldErrors }
  /** Not a form that the page made. */
  | { kind: "unknown-form" };

function textOf(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Reads and validates the form. Only rows whose value differs from what the page showed are
 * validated and returned: an untouched row is never written, so it cannot overwrite the change
 * of a colleague.
 */
export function parseStartTimesForm(formData: FormData): StartTimesFormParse {
  const ids = technicianIdsSchema.safeParse(formData.getAll("technicianId"));
  if (!ids.success) {
    return { kind: "unknown-form" };
  }
  const changes: StartTimeChange[] = [];
  const fieldErrors: StartTimeFieldErrors = {};
  for (const technicianId of new Set(ids.data)) {
    const text = textOf(formData, startTimeField(technicianId));
    const previous = previousSchema.safeParse(
      textOf(formData, previousStartTimeField(technicianId)) || null,
    );
    if (!previous.success) {
      return { kind: "unknown-form" };
    }
    if (text === (previous.data ?? "")) {
      continue;
    }
    const value = newValueSchema.safeParse(text);
    if (value.success) {
      changes.push({ technicianId, previous: previous.data, startTime: value.data });
    } else {
      fieldErrors[technicianId] = value.error.issues[0].message;
    }
  }
  return Object.keys(fieldErrors).length > 0
    ? { kind: "invalid", fieldErrors }
    : { kind: "ok", changes };
}
