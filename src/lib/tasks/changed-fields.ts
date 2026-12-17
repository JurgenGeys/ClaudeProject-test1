import type { TaskChangedField } from "@/lib/audit/events";

/** The fields of a task as the edit form can change them. */
export type TaskFieldValues = {
  customerId: string;
  locationStreet: string;
  locationPostalCode: string;
  locationCity: string;
  workType: string;
  instructions: string;
  scheduledDate: string;
  /** `14:00` from the form, `14:00:00` from the database: only hours and minutes count. */
  startTime: string;
  estimatedMinutes: number | null;
  assigneeId: string | null;
};

/** The task field names in the audit log (`changed_fields`), in the order of the form. */
const FIELDS: [TaskChangedField, (values: TaskFieldValues) => string | number | null][] = [
  ["customer", (values) => values.customerId],
  ["location_street", (values) => values.locationStreet],
  ["location_postal_code", (values) => values.locationPostalCode],
  ["location_city", (values) => values.locationCity],
  ["work_type", (values) => values.workType],
  ["instructions", (values) => values.instructions],
  ["scheduled_date", (values) => values.scheduledDate],
  ["start_time", (values) => values.startTime.slice(0, 5)],
  ["estimated_minutes", (values) => values.estimatedMinutes],
  ["assignee", (values) => values.assigneeId],
];

/**
 * The names of the fields that differ between the task as it was and as it is saved (ADR-0007:
 * `task_updated` keeps the names, never the values). Empty when a save changed nothing.
 */
export function changedTaskFields(
  before: TaskFieldValues,
  after: TaskFieldValues,
): TaskChangedField[] {
  return FIELDS.filter(([, read]) => read(before) !== read(after)).map(([name]) => name);
}
