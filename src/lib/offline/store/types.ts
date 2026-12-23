/**
 * The snapshot as the phone keeps it (design offline 6.4 and 7.3). Only types, no imports, so the
 * store stays usable in the browser without a bundler step.
 *
 * To do when BT-O02 is merged (#282 follow-up): its `src/lib/offline/schemas.ts` defines the same
 * shape as a Zod schema. These types must then come from that schema, so it is written down once.
 */
import type { TaskStatus, WorkType } from "../../tasks/types";

export type SnapshotAccount = { id: string; name: string };

export type SnapshotSession = {
  /** The Auth `session_id`: not a secret, never in an address or a log. */
  tag: string;
  startedAt: string;
  /** Calculated by the server (ADR-0008); the phone only compares it with its own clock. */
  expiresAt: string;
};

export type SnapshotTask = {
  number: number;
  status: Extract<TaskStatus, "assigned" | "picked_up">;
  customerName: string;
  workType: WorkType;
  scheduledDate: string;
  startTime: string;
  estimatedMinutes: number;
  locationStreet: string;
  locationPostalCode: string;
  locationCity: string;
  customerPhone: string | null;
  customerNotes: string | null;
  instructions: string;
  version: string;
  pickedUpAt: string | null;
};

export type SnapshotRejection = {
  taskNumber: number;
  workedMinutes: number;
  notes: string | null;
  deviceCompletedAt: string;
  reason: string;
};

export type OfflineSnapshot = {
  account: SnapshotAccount;
  session: SnapshotSession;
  serverTime: string;
  today: string;
  companyPhone: string | null;
  tasks: SnapshotTask[];
  rejected: SnapshotRejection[];
};

/** A snapshot that was read back, with the moment (clock of the phone) it was stored. */
export type StoredSnapshot = OfflineSnapshot & { syncedAt: string };
