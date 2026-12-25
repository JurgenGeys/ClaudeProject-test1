/**
 * Fetches the saved copy once and puts it in the store (design offline 6.4 and 8.6). Client only.
 * It only ever replaces the whole copy, or leaves it exactly as it was.
 */
import { offlineSnapshotSchema, type OfflineApiError, type OfflineSnapshot } from "../schemas";
import type { EndedReason } from "../sign-out/leave-ended-session";
import type { OfflineStore } from "../store/offline-store";

export const SNAPSHOT_PATH = "/api/offline/v1/snapshot";
/** How long to wait for the network (decision N-3), as long as the service worker waits. */
export const NETWORK_TIMEOUT_MS = 5000;

export type SyncResult =
  | "updated"
  /** No connection, or no usable answer: the copy and its time are as before (US-41 AC-5). */
  | "failed"
  /** The server says this phone may no longer hold the data. */
  | "wiped"
  /** Nothing was written: signing out, or wiped while the answer was on its way. */
  | "skipped";

/**
 * The refusals after which the phone keeps nothing (design 6.4 and 8.5). `retry` is not one: then
 * nothing is wrong with the account.
 */
const ENDING_REFUSALS = [
  "signed_out",
  "session_expired",
  "account_inactive",
  "forbidden",
] as const satisfies readonly OfflineApiError[];

type Answer =
  | { kind: "snapshot"; snapshot: OfflineSnapshot }
  | { kind: "ended"; reason: EndedReason }
  | { kind: "failed" };

/**
 * Only an answer of our own route counts: a 401 of a hotel network or of the host has no error
 * code of ours and must not wipe anything.
 */
function endingRefusal(body: unknown) {
  const error = (body as { error?: unknown } | null)?.error;
  return ENDING_REFUSALS.find((refusal) => refusal === error);
}

async function requestSnapshot(): Promise<Answer> {
  try {
    const response = await fetch(SNAPSHOT_PATH, {
      cache: "no-store",
      signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS),
    });
    const body: unknown = await response.json();
    if (!response.ok) {
      const reason = endingRefusal(body);
      return reason ? { kind: "ended", reason } : { kind: "failed" };
    }
    // Checked here, so a wrong answer never replaces a copy that can still be used.
    const parsed = offlineSnapshotSchema.safeParse(body);
    return parsed.success ? { kind: "snapshot", snapshot: parsed.data } : { kind: "failed" };
  } catch {
    // Offline, too slow, or not JSON.
    return { kind: "failed" };
  }
}

export async function syncSnapshot(
  store: OfflineStore,
  accountId: string,
  /** The phone may no longer show data: refused by the server, or the session is over. */
  onEnded?: (reason: EndedReason) => void,
): Promise<SyncResult> {
  // Also applies the end of the session and removes the data of another account, connection or not.
  const before = await store.read({ now: new Date(), accountId });
  if (before.status === "signing-out") {
    return "skipped";
  }
  if (before.status === "expired") {
    onEnded?.("expired_on_phone");
  }
  const answer = await requestSnapshot();
  if (answer.kind === "failed") {
    return "failed";
  }
  if (answer.kind === "ended") {
    await store.wipe();
    onEnded?.(answer.reason);
    return "wiped";
  }
  const saved = await store.save(answer.snapshot, new Date());
  if (saved !== "saved") {
    return "skipped";
  }
  // The clock of the phone can be ahead: the copy is then already past its end.
  const after = await store.read({ now: new Date(), accountId });
  return after.status === "ready" ? "updated" : "wiped";
}
