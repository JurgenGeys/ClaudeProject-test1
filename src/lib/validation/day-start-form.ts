import { z } from "@/lib/zod";

import { dayStartTimeSchema } from "./start-time";
import { dayParam } from "./task-overview";

/** The dialog "Startuur voor één dag" (B8): which technician on which day, and the new time. */
const targetSchema = z.object({ technicianId: z.uuid(), day: dayParam });

export type DayStartTarget = z.infer<typeof targetSchema>;

export type DayStartFormParse<T> =
  | { kind: "ok"; data: T }
  | { kind: "invalid"; fieldError: string }
  /** Not a form that the page made. */
  | { kind: "unknown-form" };

/** For "Terug naar standaard": the time in the field does not count. */
export function parseDayStartTarget(formData: FormData): DayStartFormParse<DayStartTarget> {
  const parsed = targetSchema.safeParse({
    technicianId: formData.get("technicianId"),
    day: formData.get("day"),
  });
  return parsed.success ? { kind: "ok", data: parsed.data } : { kind: "unknown-form" };
}

export function parseDayStartForm(
  formData: FormData,
): DayStartFormParse<DayStartTarget & { startTime: string }> {
  const target = parseDayStartTarget(formData);
  if (target.kind !== "ok") {
    return target;
  }
  const time = dayStartTimeSchema.safeParse(formData.get("startTime") ?? "");
  return time.success
    ? { kind: "ok", data: { ...target.data, startTime: time.data } }
    : { kind: "invalid", fieldError: time.error.issues[0].message };
}
