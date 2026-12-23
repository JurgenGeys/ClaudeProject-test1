import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { OfflineStore } from "../store/offline-store";

const { syncSnapshot } = vi.hoisted(() => ({ syncSnapshot: vi.fn() }));
vi.mock("./sync-snapshot", () => ({ syncSnapshot }));

import { requestSync } from "./request-sync";
import { EXPIRY_CHECK_INTERVAL_MS, startSyncSchedule, SYNC_INTERVAL_MS } from "./schedule-sync";

const read = vi.fn();
const store = { read } as unknown as OfflineStore;

let stop: () => void;

const settle = () => vi.advanceTimersByTimeAsync(0);

function setVisibility(state: DocumentVisibilityState): void {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  document.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  vi.useFakeTimers();
  syncSnapshot.mockReset().mockResolvedValue("updated");
  read.mockReset().mockResolvedValue({ status: "ready" });
  stop = startSyncSchedule(store, "account-1");
});

afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("when the copy is updated", () => {
  it("on request of a screen", async () => {
    requestSync();
    await settle();
    expect(syncSnapshot).toHaveBeenCalledExactlyOnceWith(store, "account-1", undefined);
  });

  it("when the connection is back", async () => {
    window.dispatchEvent(new Event("online"));
    await settle();
    expect(syncSnapshot).toHaveBeenCalledOnce();
  });

  it("on return to the app, not on leaving it", async () => {
    setVisibility("hidden");
    await settle();
    expect(syncSnapshot).not.toHaveBeenCalled();
    setVisibility("visible");
    await settle();
    expect(syncSnapshot).toHaveBeenCalledOnce();
  });

  it("every 5 minutes while the app is open", async () => {
    await vi.advanceTimersByTimeAsync(SYNC_INTERVAL_MS - 1);
    expect(syncSnapshot).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(syncSnapshot).toHaveBeenCalledOnce();
    expect(SYNC_INTERVAL_MS).toBe(300_000);
  });

  it("once more after the one that is busy, however often it was asked", async () => {
    let finish: () => void = () => undefined;
    syncSnapshot.mockImplementationOnce(
      () => new Promise<void>((resolve) => (finish = () => resolve())),
    );
    requestSync();
    requestSync();
    requestSync();
    await settle();
    expect(syncSnapshot).toHaveBeenCalledOnce();

    finish();
    await settle();
    expect(syncSnapshot).toHaveBeenCalledTimes(2);
  });

  it("again after an update that failed with an error, without logging what it holds", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    syncSnapshot.mockRejectedValueOnce(new Error("Bakkerij Peeters"));
    requestSync();
    await settle();
    expect(warn).toHaveBeenCalledWith("Offline sync failed", "Error");
    requestSync();
    await settle();
    expect(syncSnapshot).toHaveBeenCalledTimes(2);
  });
});

describe("the end of the session", () => {
  it("is checked every minute", async () => {
    await vi.advanceTimersByTimeAsync(2 * EXPIRY_CHECK_INTERVAL_MS);
    expect(read).toHaveBeenCalledTimes(2);
    expect(read).toHaveBeenCalledWith({ now: new Date(), accountId: "account-1" });
    expect(EXPIRY_CHECK_INTERVAL_MS).toBe(60_000);
  });
});

it("does nothing any more after stopping", async () => {
  stop();
  requestSync();
  window.dispatchEvent(new Event("online"));
  setVisibility("visible");
  await vi.advanceTimersByTimeAsync(SYNC_INTERVAL_MS);
  expect(syncSnapshot).not.toHaveBeenCalled();
  expect(read).not.toHaveBeenCalled();
});
