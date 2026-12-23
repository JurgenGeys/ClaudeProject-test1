import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/my-tasks";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

let offlineAllowed = true;
vi.mock("@/lib/offline/platform", () => ({ isOfflineAllowed: () => offlineAllowed }));

const h = vi.hoisted(() => ({
  close: vi.fn(),
  createDatabase: vi.fn(),
  stop: vi.fn(),
  start: vi.fn(),
  requestSync: vi.fn(),
  read: vi.fn(),
}));
vi.mock("@/lib/offline/store/indexed-db", () => ({ createIndexedDbDatabase: h.createDatabase }));
vi.mock("@/lib/offline/store/offline-store", () => ({
  createOfflineStore: () => ({ close: h.close, read: h.read }),
}));
vi.mock("@/lib/offline/sync/schedule-sync", () => ({ startSyncSchedule: h.start }));
vi.mock("@/lib/offline/sync/request-sync", () => ({ requestSync: h.requestSync }));

import { OfflineProvider } from "./offline-provider";

beforeEach(() => {
  pathname = "/my-tasks";
  offlineAllowed = true;
  vi.resetAllMocks();
  h.start.mockReturnValue(h.stop);
  h.read.mockResolvedValue({ status: "empty" });
});

describe("OfflineProvider", () => {
  it("starts the updates for the signed-in account and asks for one on opening", () => {
    render(<OfflineProvider accountId="account-1" />);
    expect(h.start).toHaveBeenCalledExactlyOnceWith(
      { close: h.close, read: h.read },
      "account-1",
      expect.anything(),
    );
    expect(h.requestSync).toHaveBeenCalledOnce();
    // The listener must be there before the request.
    expect(h.start.mock.invocationCallOrder[0]).toBeLessThan(
      h.requestSync.mock.invocationCallOrder[0],
    );
  });

  it("asks again when another page is opened, with the same store", () => {
    const { rerender } = render(<OfflineProvider accountId="account-1" />);
    pathname = "/my-tasks/1042";
    rerender(<OfflineProvider accountId="account-1" />);
    expect(h.requestSync).toHaveBeenCalledTimes(2);
    expect(h.start).toHaveBeenCalledOnce();
  });

  it("stops and closes the store when the technician leaves", () => {
    const { unmount } = render(<OfflineProvider accountId="account-1" />);
    unmount();
    expect(h.stop).toHaveBeenCalledOnce();
    expect(h.close).toHaveBeenCalledOnce();
  });

  it("keeps nothing on a device that may not work offline", () => {
    offlineAllowed = false;
    render(<OfflineProvider accountId="account-1" />);
    expect(h.createDatabase).not.toHaveBeenCalled();
    expect(h.start).not.toHaveBeenCalled();
  });
});

describe("the connection bar on the pages with a connection", () => {
  const snapshot = { syncedAt: "2026-12-23T06:45:00.000Z", companyPhone: null };
  let listeners: { onSync: (result: "updated" | "failed") => void };

  /** Lets the store answer and the screen follow. */
  const settle = () => act(async () => undefined);
  const report = async (result: "updated" | "failed") => {
    await act(async () => listeners.onSync(result));
    await settle();
  };
  const setOnline = (isOnline: boolean) =>
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(isOnline);

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-23T08:00:00.000Z"));
    h.read.mockResolvedValue({ status: "ready", snapshot });
    h.start.mockImplementation((_store, _account, given) => {
      listeners = given;
      return h.stop;
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const bar = () => screen.getByRole("status");

  it("US-42 AC-4: shows nothing while the updates work", async () => {
    render(<OfflineProvider accountId="account-1" />);
    await settle();
    await report("updated");
    expect(bar()).toBeEmptyDOMElement();
  });

  it("US-41 AC-5: says that updating does not work, with the unchanged time", async () => {
    setOnline(true);
    render(<OfflineProvider accountId="account-1" />);
    await settle();
    await report("failed");
    expect(bar()).toHaveTextContent(
      "Bijwerken lukt nu niet · bijgewerkt om 07:45. We proberen het opnieuw.",
    );
  });

  it("US-42 AC-1, AC-3: says offline when the connection drops, until an update works", async () => {
    setOnline(true);
    render(<OfflineProvider accountId="account-1" />);
    await settle();
    await act(async () => window.dispatchEvent(new Event("offline")));
    expect(bar()).toHaveTextContent("Offline · bijgewerkt vandaag om 07:45");

    await report("updated");
    expect(bar()).toHaveTextContent("Je bent weer online. Je taken zijn bijgewerkt.");
  });

  it("says offline when an update fails and the phone has no connection", async () => {
    setOnline(false);
    render(<OfflineProvider accountId="account-1" />);
    await settle();
    await report("failed");
    expect(bar()).toHaveTextContent("Offline");
  });
});
