import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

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
}));
vi.mock("@/lib/offline/store/indexed-db", () => ({ createIndexedDbDatabase: h.createDatabase }));
vi.mock("@/lib/offline/store/offline-store", () => ({
  createOfflineStore: () => ({ close: h.close }),
}));
vi.mock("@/lib/offline/sync/schedule-sync", () => ({ startSyncSchedule: h.start }));
vi.mock("@/lib/offline/sync/request-sync", () => ({ requestSync: h.requestSync }));

import { OfflineProvider } from "./offline-provider";

beforeEach(() => {
  pathname = "/my-tasks";
  offlineAllowed = true;
  vi.resetAllMocks();
  h.start.mockReturnValue(h.stop);
});

describe("OfflineProvider", () => {
  it("starts the updates for the signed-in account and asks for one on opening", () => {
    render(<OfflineProvider accountId="account-1" />);
    expect(h.start).toHaveBeenCalledExactlyOnceWith({ close: h.close }, "account-1");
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
