// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { OfflineSnapshot, SnapshotTask } from "../schemas";
import { createMemoryDatabase } from "../store/memory-database";
import { createOfflineStore, type OfflineStore } from "../store/offline-store";
import { NETWORK_TIMEOUT_MS, SNAPSHOT_PATH, syncSnapshot } from "./sync-snapshot";

const NOW = new Date("2026-12-23T08:00:00.000Z");
const LATER = new Date("2026-12-23T09:30:00.000Z");
const ACCOUNT = "0b6f3c1e-8a2d-4f5b-9c7e-1a2b3c4d5e6f";
const OTHER_ACCOUNT = "7d1e9a42-3b5c-4d6e-8f90-a1b2c3d4e5f6";

function task(number: number, customerName: string): SnapshotTask {
  return {
    number,
    status: "assigned",
    customerName,
    workType: "maintenance",
    scheduledDate: "2026-12-23",
    startTime: "09:00:00",
    estimatedMinutes: 45,
    locationStreet: "Dorpsstraat 1",
    locationPostalCode: "2340",
    locationCity: "Vlimmeren",
    customerPhone: "014 11 11 11",
    customerNotes: null,
    instructions: "Filters vervangen",
    version: "2026-12-22T10:00:00.000000Z",
    pickedUpAt: null,
  };
}

const PEETERS = task(1042, "Bakkerij Peeters");
const JANSSENS = task(1043, "Slagerij Janssens");

function snapshot(tasks: SnapshotTask[], accountId = ACCOUNT): OfflineSnapshot {
  return {
    account: { id: accountId, name: "Kevin Janssens" },
    session: {
      tag: "5c2a8f10-6d4b-4a9e-b3c7-2e1f0a9b8c7d",
      startedAt: "2026-12-23T07:00:00.000Z",
      expiresAt: "2026-12-30T07:00:00.000Z",
    },
    serverTime: NOW.toISOString(),
    today: "2026-12-23",
    companyPhone: null,
    tasks,
    rejected: [],
  };
}

const request = vi.fn<typeof fetch>();
const answer = (body: unknown, status = 200) =>
  request.mockResolvedValueOnce(Response.json(body, { status }));

let store: OfflineStore;

/** What the phone holds now: the customers and the time of the last successful update. */
async function held() {
  const result = await store.read({ now: new Date() });
  return result.status === "ready"
    ? {
        customers: result.snapshot.tasks.map((entry) => entry.customerName),
        syncedAt: result.snapshot.syncedAt,
      }
    : result.status;
}

/** A phone that was updated at `NOW` with two tasks; the clock is then `LATER`. */
async function filledPhone(): Promise<void> {
  answer(snapshot([PEETERS, JANSSENS]));
  await syncSnapshot(store, ACCOUNT);
  vi.setSystemTime(LATER);
}

const FILLED = {
  customers: ["Bakkerij Peeters", "Slagerij Janssens"],
  syncedAt: NOW.toISOString(),
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  request.mockReset();
  vi.stubGlobal("fetch", request);
  store = createOfflineStore(createMemoryDatabase(), { persist: async () => true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a successful update", () => {
  it("asks the snapshot route past every cache and waits 5 seconds for it (N-3)", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    answer(snapshot([PEETERS]));

    await expect(syncSnapshot(store, ACCOUNT)).resolves.toBe("updated");

    expect(timeout).toHaveBeenCalledWith(NETWORK_TIMEOUT_MS);
    expect(NETWORK_TIMEOUT_MS).toBe(5000);
    expect(request).toHaveBeenCalledWith(SNAPSHOT_PATH, {
      cache: "no-store",
      signal: timeout.mock.results[0].value,
    });
  });

  it("US-41 AC-2, US-43 AC-4: removes a task that is not his any more, with the customer data", async () => {
    await filledPhone();
    // Given to a colleague, back to Open or cancelled: the server no longer lists it.
    answer(snapshot([JANSSENS]));

    await expect(syncSnapshot(store, ACCOUNT)).resolves.toBe("updated");

    await expect(held()).resolves.toEqual({
      customers: ["Slagerij Janssens"],
      syncedAt: LATER.toISOString(),
    });
  });

  it("leaves nothing of a copy that is already past its end on the clock of the phone", async () => {
    answer(snapshot([PEETERS]));
    vi.setSystemTime(new Date("2027-01-01T00:00:00.000Z"));

    await expect(syncSnapshot(store, ACCOUNT)).resolves.toBe("wiped");
    await expect(held()).resolves.toBe("empty");
  });
});

describe("a failed update", () => {
  it.each([
    ["no connection", () => request.mockRejectedValueOnce(new TypeError("Failed to fetch"))],
    [
      "no answer in time",
      () => request.mockRejectedValueOnce(new DOMException("too slow", "TimeoutError")),
    ],
    ["a temporary problem of the server", () => answer({ error: "retry" }, 503)],
    ["a 401 that is not of our route", () => answer({ message: "Protected" }, 401)],
    [
      "a page instead of data",
      () => request.mockResolvedValueOnce(new Response("<html></html>", { status: 200 })),
    ],
    ["data in another format", () => answer({ ...snapshot([]), extra: true })],
    ["an error page without a body", () => answer(null, 500)],
  ])("BT-O04: keeps the copy and its time after %s", async (_case, fail) => {
    await filledPhone();
    fail();

    await expect(syncSnapshot(store, ACCOUNT)).resolves.toBe("failed");

    await expect(held()).resolves.toEqual(FILLED);
  });
});

describe("refusals", () => {
  it.each([
    [401, "signed_out"],
    [401, "session_expired"],
    [403, "account_inactive"],
    [403, "forbidden"],
  ])("removes everything after %i %s", async (status, error) => {
    await filledPhone();
    answer({ error }, status);

    await expect(syncSnapshot(store, ACCOUNT)).resolves.toBe("wiped");

    await expect(held()).resolves.toBe("empty");
  });
});

describe("what the phone already holds", () => {
  it("removes the copy of another account before asking, also without a connection", async () => {
    await filledPhone();
    request.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await syncSnapshot(store, OTHER_ACCOUNT);

    await expect(held()).resolves.toBe("empty");
  });

  it("asks and writes nothing while signing out", async () => {
    await store.wipeForSignOut();

    await expect(syncSnapshot(store, ACCOUNT)).resolves.toBe("skipped");

    expect(request).not.toHaveBeenCalled();
  });

  it("writes nothing when signing out started while the answer was on its way", async () => {
    request.mockImplementationOnce(async () => {
      await store.wipeForSignOut();
      return Response.json(snapshot([PEETERS]));
    });

    await expect(syncSnapshot(store, ACCOUNT)).resolves.toBe("skipped");

    await expect(held()).resolves.toBe("signing-out");
  });
});

describe("BT-O06: telling the screen that the phone may no longer show data", () => {
  it.each([
    [401, "signed_out"],
    [401, "session_expired"],
    [403, "account_inactive"],
    [403, "forbidden"],
  ])("passes on %i %s, after the wipe", async (status, error) => {
    await filledPhone();
    answer({ error }, status);
    const onEnded = vi.fn();

    await syncSnapshot(store, ACCOUNT, onEnded);

    expect(onEnded).toHaveBeenCalledExactlyOnceWith(error);
  });

  it("says nothing for an answer that is not one of ours", async () => {
    await filledPhone();
    answer({}, 401);
    const onEnded = vi.fn();

    await syncSnapshot(store, ACCOUNT, onEnded);

    expect(onEnded).not.toHaveBeenCalled();
  });

  it("says when the session ran out by the clock of the phone, also without a connection", async () => {
    await filledPhone();
    vi.setSystemTime(new Date("2026-12-31T00:00:00.000Z"));
    request.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const onEnded = vi.fn();

    await syncSnapshot(store, ACCOUNT, onEnded);

    expect(onEnded).toHaveBeenCalledExactlyOnceWith("expired_on_phone");
    await expect(held()).resolves.toBe("empty");
  });
});
