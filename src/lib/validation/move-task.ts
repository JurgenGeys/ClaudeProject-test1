import { TASK_MOVE_SOURCES, type TaskMoveSource } from "@/lib/audit/events";
import { z } from "@/lib/zod";

import { isoDate, quarterTime } from "./fields";
import { TASK_MESSAGES } from "./messages";
import { parseTaskNumber } from "./task-number";
import { versionSchema } from "./update-task";

/**
 * A move on the calendar (design B8): which task, its version, and the new day, hour and
 * technician. Nothing else is read. The browser sends these fields itself, so a mistake in them
 * is not something a user can repair: the whole form is refused.
 */
export type MoveTaskData = {
  number: number;
  /** `updated_at` as `2026-11-25T18:44:00.123456Z`, as the calendar read it. */
  version: string;
  scheduledDate: string;
  startTime: string;
  /** `null`: back to "Niet ingepland", which only "Ongedaan maken" does. */
  assigneeId: string | null;
  source: TaskMoveSource;
};

const moveTaskSchema = z
  .object({
    version: versionSchema,
    scheduledDate: isoDate(TASK_MESSAGES.dateRequired),
    startTime: quarterTime(TASK_MESSAGES.startTimeRequired),
    assigneeId: z.union([z.literal("").transform(() => null), z.uuid()]),
    source: z.enum(TASK_MOVE_SOURCES),
  })
  .refine((data) => data.assigneeId !== null || data.source === "undo");

/** Reads and validates the form on the server; `null` when it is not one of the calendar. */
export function parseMoveTaskForm(formData: FormData): MoveTaskData | null {
  const number = parseTaskNumber(formData.get("taskNumber"));
  const fields = moveTaskSchema.safeParse(
    Object.fromEntries(
      ["version", "scheduledDate", "startTime", "assigneeId", "source"].map((name) => [
        name,
        formData.get(name),
      ]),
    ),
  );
  return number !== null && fields.success ? { number, ...fields.data } : null;
}
