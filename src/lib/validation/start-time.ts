import { EARLIEST_DEPOT_START, LATEST_DEPOT_START } from "@/lib/tasks/limits";
import { z } from "@/lib/zod";

import { START_TIME_MESSAGES } from "./messages";

/**
 * A start time at the depot, `HH:MM` (US-27). Each step stops the next one, so a value gets one
 * message: first "no time", then "no quarter", then "outside the bounds". A form where the field
 * may stay empty ("not set") wraps this in `optionalField`.
 */
export const startTimeSchema = z
  .string({ error: START_TIME_MESSAGES.required })
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: START_TIME_MESSAGES.required, abort: true })
  .regex(/:(00|15|30|45)$/, { error: START_TIME_MESSAGES.notQuarter, abort: true })
  // `HH:MM` with leading zeros sorts like the time itself.
  .refine((value) => value >= EARLIEST_DEPOT_START && value <= LATEST_DEPOT_START, {
    error: START_TIME_MESSAGES.outOfRange,
  });
