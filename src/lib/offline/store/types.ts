/**
 * The snapshot as the phone keeps it (design offline 6.4 and 7.3). The shape is written down once,
 * in `../schemas.ts`; only types come from there.
 */
import type { OfflineSnapshot } from "../schemas";

export type { OfflineSnapshot, SnapshotTask } from "../schemas";

/** A snapshot that was read back, with the moment (clock of the phone) it was stored. */
export type StoredSnapshot = OfflineSnapshot & { syncedAt: string };
