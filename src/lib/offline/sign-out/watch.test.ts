// @vitest-environment-options { "url": "https://localhost/my-tasks" }
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  hide: vi.fn(),
  leave: vi.fn(),
  current: "",
}));
vi.mock("./leave", () => ({
  hidePage: h.hide,
  leaveSignedOutDocument: h.leave,
  isCurrentDocument: (path: string) => path === h.current,
}));

import { announceSignOut } from "./channel";
import { watchSignOut } from "./watch";

const onMarker = vi.fn();
const onElsewhere = vi.fn();
let stop: () => void;

const pageShow = (persisted: boolean) =>
  window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));

beforeEach(() => {
  vi.resetAllMocks();
  h.current = "";
  stop = watchSignOut({ onMarker, onElsewhere });
});

afterEach(() => {
  stop();
  vi.unstubAllGlobals();
  document.cookie = "__Host-sign_out_pending=; Secure; Path=/; Max-Age=0";
});

describe("BT-O06: what a screen of the technician watches for", () => {
  it("always reloads a page that comes back from the memory of the browser", () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { reload });
    pageShow(false);
    expect(reload).not.toHaveBeenCalled();
    pageShow(true);
    expect(reload).toHaveBeenCalledOnce();
  });

  it("looks for the marker when the tab is visible again", () => {
    document.dispatchEvent(new Event("visibilitychange"));
    expect(onMarker).not.toHaveBeenCalled();
    document.cookie = "__Host-sign_out_pending=1; Secure; Path=/";
    document.dispatchEvent(new Event("visibilitychange"));
    expect(onMarker).toHaveBeenCalledOnce();
  });

  it("hides at once when another tab signs out, and leaves when it says so", async () => {
    announceSignOut({ type: "hide" });
    await vi.waitFor(() => expect(h.hide).toHaveBeenCalledOnce());
    expect(onElsewhere).toHaveBeenCalledOnce();
    expect(h.leave).not.toHaveBeenCalled();

    announceSignOut({ type: "leave", to: "/auth/finish-sign-out" });
    await vi.waitFor(() =>
      expect(h.leave).toHaveBeenCalledExactlyOnceWith("/auth/finish-sign-out"),
    );
  });

  it("leaves the screen 'Je bent uitgelogd' of this tab alone", async () => {
    h.current = "/offline?signed-out";
    announceSignOut({ type: "hide" });
    announceSignOut({ type: "leave", to: "/offline?signed-out" });
    await vi.waitFor(() => expect(onElsewhere).toHaveBeenCalledTimes(2));
    expect(h.hide).not.toHaveBeenCalled();
    expect(h.leave).not.toHaveBeenCalled();
  });
});
