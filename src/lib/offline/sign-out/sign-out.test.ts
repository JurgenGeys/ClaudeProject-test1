// @vitest-environment-options { "url": "https://localhost/my-tasks" }
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  steps: [] as string[],
  reachable: true,
  current: "",
  wipe: vi.fn(),
}));
vi.mock("./leave", () => ({
  hidePage: () => h.steps.push("hide"),
  isCurrentDocument: (path: string) => path === h.current,
  isServerReachable: async () => h.reachable,
  leaveSignedOutDocument: (path: string) => h.steps.push(`leave ${path}`),
}));
vi.mock("./local-data", () => ({ wipeForSignOut: h.wipe }));
vi.mock("./channel", () => ({
  announceSignOut: (message: { type: string }) => h.steps.push(`announce ${message.type}`),
}));

import { leaveEndedSession, type EndedReason } from "./leave-ended-session";
import { finishSignOut, signOutFromPhone } from "./sign-out";

const hasMarker = () => document.cookie.includes("__Host-sign_out_pending=1");
const clearMarker = () => (document.cookie = "__Host-sign_out_pending=; Secure; Path=/; Max-Age=0");

beforeEach(() => {
  h.steps.length = 0;
  h.reachable = true;
  h.current = "";
  h.wipe.mockReset();
  h.wipe.mockImplementation(async () => {
    h.steps.push(hasMarker() ? "wipe with marker" : "wipe WITHOUT marker");
    return true;
  });
});

afterEach(() => {
  clearMarker();
});

describe("BT-O06: the order of signing out (design offline 5.8)", () => {
  it("sets the marker, hides, wipes and only then leaves for the server", async () => {
    await signOutFromPhone();
    expect(h.steps).toEqual([
      "hide",
      "announce hide",
      "wipe with marker",
      "announce leave",
      "leave /auth/finish-sign-out",
    ]);
  });

  it("goes to the screen of the shell without a connection", async () => {
    h.reachable = false;
    await signOutFromPhone();
    expect(h.steps.at(-1)).toBe("leave /offline?signed-out");
  });

  it("stays on that screen while there is still no connection", async () => {
    h.reachable = false;
    h.current = "/offline?signed-out";
    await expect(finishSignOut()).resolves.toEqual({ isWiped: true });
    expect(h.steps).not.toContain("leave /offline?signed-out");
  });

  it("leaves also when the wipe fails: the server refuses everything and G1 tries again", async () => {
    h.wipe.mockResolvedValue(false);
    await expect(finishSignOut()).resolves.toEqual({ isWiped: false });
    expect(h.steps).toContain("leave /auth/finish-sign-out");
  });
});

describe("BT-O06: leaving after the server or the clock ends the session", () => {
  it.each([
    ["signed_out", "/login"],
    ["session_expired", "/login?reason=expired"],
    ["forbidden", "/"],
    ["expired_on_phone", "/auth/session-expired"],
  ] as [EndedReason, string][])("goes to the right page after %s", async (reason, path) => {
    await leaveEndedSession(reason);
    expect(h.steps).toEqual([`leave ${path}`]);
  });

  it("US-08 AC-4: a deactivated account goes to G1 with the message", async () => {
    await leaveEndedSession("account_inactive");
    expect(h.steps).toEqual(["leave /login?reason=disabled"]);
  });

  it("shows the message in the shell when the session is over without a connection", async () => {
    h.reachable = false;
    await leaveEndedSession("expired_on_phone");
    expect(h.steps).toEqual(["leave /offline#/verlopen"]);
  });

  it("completes the own sign-out when the 401 is the one of the proxy", async () => {
    document.cookie = "__Host-sign_out_pending=1; Secure; Path=/";
    await leaveEndedSession("signed_out");
    expect(h.steps).toContain("leave /auth/finish-sign-out");
  });
});
