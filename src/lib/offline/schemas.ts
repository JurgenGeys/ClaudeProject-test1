/**
 * The contract between the phone and the server for working without a connection (design offline
 * 6.4). Shared by both, so it imports nothing that only exists on the server. The objects are
 * strict: a field that is not listed here (A41: only what is needed to do the work) makes the
 * server refuse to send the answer.
 */
import { workTypes } from "@/lib/tasks/types";
import { z } from "@/lib/zod";

/** The statuses a task in the saved copy can have (A40). */
const snapshotTaskStatuses = ["assigned", "picked_up"] as const;

const snapshotTaskSchema = z.strictObject({
  number: z.int().positive(),
  status: z.enum(snapshotTaskStatuses),
  customerName: z.string(),
  workType: z.enum(workTypes),
  /** `2026-11-24` and `14:00:00` (Belgian wall clock, A22). */
  scheduledDate: z.iso.date(),
  startTime: z.iso.time(),
  estimatedMinutes: z.int().positive(),
  /** The place of work of the task itself, which can differ from the customer's address. */
  locationStreet: z.string(),
  locationPostalCode: z.string(),
  locationCity: z.string(),
  customerPhone: z.string().nullable(),
  customerNotes: z.string().nullable(),
  instructions: z.string(),
  /** Sent back with an offline action, to see afterwards what the technician had in front of him. */
  version: z.iso.datetime(),
  pickedUpAt: z.iso.datetime().nullable(),
});

/** An own offline completion that the office still has to decide on (US-49). */
const rejectedCompletionSchema = z.strictObject({
  taskNumber: z.int().positive(),
  workedMinutes: z.int().positive(),
  notes: z.string().nullable(),
  deviceCompletedAt: z.iso.datetime(),
  reason: z.string(),
});

export const offlineSnapshotSchema = z.strictObject({
  account: z.strictObject({ id: z.uuid(), name: z.string() }),
  session: z.strictObject({
    /** The `session_id` of this sign-in. Not a secret, but never in an address or a log (6.5). */
    tag: z.uuid(),
    startedAt: z.iso.datetime(),
    /** Calculated by the server: the phone does not know the rule of ADR-0008 itself. */
    expiresAt: z.iso.datetime(),
  }),
  serverTime: z.iso.datetime(),
  /** The Belgian day of the server, which decides what "today" is (A40). */
  today: z.iso.date(),
  companyPhone: z.string().nullable(),
  tasks: z.array(snapshotTaskSchema),
  rejected: z.array(rejectedCompletionSchema),
});

export type OfflineSnapshot = z.infer<typeof offlineSnapshotSchema>;
export type SnapshotTask = z.infer<typeof snapshotTaskSchema>;

/**
 * Why the server gave no saved copy, as `{ "error": … }`:
 * `signed_out` (401), `session_expired` (401), `account_inactive` (403), `forbidden` (403) and
 * `retry` (503: nothing is wrong with the account, try again later).
 */
export type OfflineApiError =
  "signed_out" | "session_expired" | "account_inactive" | "forbidden" | "retry";
