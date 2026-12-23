import { TEXT_LIMITS } from "@/lib/tasks/limits";
import { z } from "@/lib/zod";

import { BELGIAN_POSTAL_CODE, requiredText } from "./fields";
import { TASK_MESSAGES } from "./messages";

/** Address of the depot (calendar design B9): the same rules as the location of a task. */
export const depotSchema = z.object({
  street: requiredText(TASK_MESSAGES.streetRequired, TEXT_LIMITS.street, TASK_MESSAGES.tooLong),
  postalCode: z
    .string({ error: TASK_MESSAGES.postalCodeInvalid })
    .trim()
    .regex(BELGIAN_POSTAL_CODE, { error: TASK_MESSAGES.postalCodeInvalid }),
  city: requiredText(TASK_MESSAGES.cityRequired, TEXT_LIMITS.city, TASK_MESSAGES.tooLong),
});

export type DepotInput = z.infer<typeof depotSchema>;
