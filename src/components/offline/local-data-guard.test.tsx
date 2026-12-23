// @vitest-environment-options { "url": "https://localhost/login" }
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  allowed: true,
  isTechnicianDocument: false,
  leave: vi.fn(),
  wipe: vi.fn(),
  wipeForSignOut: vi.fn(),
  isSignOutPending: vi.fn(),
  clearSignOutPending: vi.fn(),
}));
vi.mock("@/lib/offline/platform", () => ({
  isOfflineAllowed: () => h.allowed,
  isIOS: () => false,
  isStandalone: () => false,
}));
vi.mock("@/lib/offline/store/indexed-db", () => ({ createIndexedDbDatabase: () => ({}) }));
vi.mock("@/lib/offline/store/offline-store", () => ({
  createOfflineStore: () => ({ ...h, close: () => undefined }),
}));
vi.mock("@/lib/offline/sign-out/leave", () => ({
  leaveSignedOutDocument: h.leave,
  isTechnicianDocument: () => h.isTechnicianDocument,
}));

import { LocalDataGuard } from "./local-data-guard";

const setMarker = () => (document.cookie = "__Host-sign_out_pending=1; Secure; Path=/");
const hasMarker = () => document.cookie.includes("__Host-sign_out_pending=1");

async function open({ isAfterSignOut = false, hasNoSession = true, companyPhone = "" } = {}) {
  render(
    <LocalDataGuard
      isAfterSignOut={isAfterSignOut}
      hasNoSession={hasNoSession}
      companyPhone={companyPhone || undefined}
    >
      <form aria-label="Aanmelden" />
    </LocalDataGuard>,
  );
  await act(async () => undefined);
}

const form = () => screen.queryByRole("form", { name: "Aanmelden" });

beforeEach(() => {
  vi.stubGlobal("indexedDB", {});
  h.allowed = true;
  h.isTechnicianDocument = false;
  for (const mock of [
    h.leave,
    h.wipe,
    h.wipeForSignOut,
    h.isSignOutPending,
    h.clearSignOutPending,
  ]) {
    mock.mockReset();
  }
  h.isSignOutPending.mockResolvedValue(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.cookie = "__Host-sign_out_pending=; Secure; Path=/; Max-Age=0";
});

describe("BT-O06: the clean-up on G1 (design offline 5.9)", () => {
  it("shows no form before the clean-up is done", async () => {
    h.wipe.mockReturnValue(new Promise(() => undefined));
    await open();
    expect(form()).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Even geduld");
  });

  it("wipes what an earlier sign-in left, without a word, and then shows the form", async () => {
    await open();
    expect(h.wipe).toHaveBeenCalledOnce();
    expect(form()).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(h.leave).not.toHaveBeenCalled();
  });

  it("leaves the copy alone when nobody can tell whether there is a session", async () => {
    await open({ hasNoSession: false });
    expect(h.wipe).not.toHaveBeenCalled();
    expect(form()).toBeInTheDocument();
  });

  it("after signing out: wipes, removes the flag, unregisters the worker and says so", async () => {
    const unregister = vi.fn().mockResolvedValue(true);
    vi.stubGlobal("navigator", {
      serviceWorker: { getRegistrations: async () => [{ unregister }] },
    });
    h.isSignOutPending.mockResolvedValue(true);
    await open({ isAfterSignOut: true });

    expect(h.wipe).toHaveBeenCalledOnce();
    expect(h.clearSignOutPending).toHaveBeenCalledOnce();
    expect(unregister).toHaveBeenCalledOnce();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Je bent uitgelogd. Er staan geen taken of klantgegevens meer op deze gsm.",
    );
    expect(form()).toBeInTheDocument();
    expect(h.leave).not.toHaveBeenCalled();
  });

  it.each([
    ["the flag", () => h.isSignOutPending.mockResolvedValue(true)],
    ["the marker (crash before the wipe)", setMarker],
  ])("completes an interrupted sign-out found by %s", async (_case, arrange) => {
    arrange();
    await open();
    expect(h.wipeForSignOut).toHaveBeenCalledOnce();
    // Also set again when only the flag was left: the route does nothing without it.
    expect(hasMarker()).toBe(true);
    expect(h.leave).toHaveBeenCalledExactlyOnceWith("/auth/finish-sign-out");
    expect(form()).not.toBeInTheDocument();
  });

  it("keeps the form away when the flag cannot be removed, and never navigates", async () => {
    h.clearSignOutPending.mockRejectedValue(new Error("storage"));
    await open({ isAfterSignOut: true, companyPhone: "014 00 00 00" });

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Uitloggen is nog niet helemaal klaar");
    expect(alert).toHaveTextContent(
      "De gegevens van de vorige aanmelding zijn van deze gsm gewist",
    );
    expect(screen.getByRole("link", { name: "Bel kantoor" })).toHaveAttribute(
      "href",
      "tel:014000000",
    );
    await act(async () => screen.getByRole("button", { name: "Opnieuw proberen" }).click());
    expect(h.wipe).toHaveBeenCalledTimes(2);
    expect(form()).not.toBeInTheDocument();
    expect(h.leave).not.toHaveBeenCalled();
  });

  it("does not remove the flag while the marker cookie is still there", async () => {
    setMarker();
    await open({ isAfterSignOut: true });
    expect(h.clearSignOutPending).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("does not claim a wipe that failed", async () => {
    h.wipe.mockRejectedValue(new Error("storage"));
    await open({ isAfterSignOut: true });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("De app kon het uitloggen niet afronden.");
    expect(alert).not.toHaveTextContent("gewist");
    expect(screen.queryByRole("link", { name: "Bel kantoor" })).not.toBeInTheDocument();
    expect(form()).not.toBeInTheDocument();
  });

  it("opens no database on a device that keeps nothing", async () => {
    h.allowed = false;
    await open();
    expect(h.wipe).not.toHaveBeenCalled();
    expect(form()).toBeInTheDocument();
  });

  it("loads itself again when the memory still holds pages of the technician", async () => {
    h.isTechnicianDocument = true;
    await open();
    expect(h.leave).toHaveBeenCalledExactlyOnceWith("/login");
    expect(form()).not.toBeInTheDocument();
  });
});
