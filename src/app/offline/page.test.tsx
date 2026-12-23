import { act, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { OfflineSnapshot, SnapshotTask } from "@/lib/offline/schemas";
import type { ReadResult } from "@/lib/offline/store/offline-store";
import type { SyncListeners } from "@/lib/offline/sync/schedule-sync";

const h = vi.hoisted(() => ({
  allowed: true,
  read: vi.fn(),
  close: vi.fn(),
  stop: vi.fn(),
  start: vi.fn(),
  requestSync: vi.fn(),
}));
vi.mock("@/components/auth/phone-sign-out-button", () => ({
  PhoneSignOutButton: () => <button>Uitloggen</button>,
}));
const leaveEndedSession = vi.hoisted(() => vi.fn());
vi.mock("@/lib/offline/sign-out/leave-ended-session", () => ({
  leaveEndedSession,
  EXPIRED_SHELL_HASH: "#/verlopen",
}));
const finishSignOut = vi.hoisted(() => vi.fn());
vi.mock("@/lib/offline/sign-out/sign-out", () => ({ finishSignOut }));
vi.mock("@/lib/offline/platform", () => ({
  isOfflineAllowed: () => h.allowed,
  isIOS: () => false,
  isStandalone: () => false,
}));
vi.mock("@/lib/offline/store/indexed-db", () => ({ createIndexedDbDatabase: () => ({}) }));
vi.mock("@/lib/offline/store/offline-store", () => ({
  createOfflineStore: () => ({ read: h.read, close: h.close }),
}));
vi.mock("@/lib/offline/sync/schedule-sync", () => ({ startSyncSchedule: h.start }));
vi.mock("@/lib/offline/sync/request-sync", () => ({ requestSync: h.requestSync }));

import OfflinePage from "./page";

/** Wednesday 23/12/2026 at 09:00 in Belgium. */
const NOW = new Date("2026-12-23T08:00:00.000Z");

function task(number: number, extra: Partial<SnapshotTask> = {}): SnapshotTask {
  return {
    number,
    status: "assigned",
    customerName: `Klant ${number}`,
    workType: "maintenance",
    scheduledDate: "2026-12-23",
    startTime: "09:00:00",
    estimatedMinutes: 45,
    locationStreet: "Dorpsstraat 1",
    locationPostalCode: "2340",
    locationCity: "Vlimmeren",
    customerPhone: "014 11 11 11",
    customerNotes: "Sleutel bij de buren",
    instructions: "Filters vervangen\nKoelmiddel meten",
    version: "2026-12-22T10:00:00.000000Z",
    pickedUpAt: null,
    ...extra,
  };
}

const BUSY = task(1041, {
  status: "picked_up",
  scheduledDate: "2026-12-22",
  pickedUpAt: "2026-12-23T06:48:00.000Z",
});
const TODAY = task(1042);

function ready(
  tasks: SnapshotTask[] = [BUSY, TODAY],
  syncedAt = "2026-12-23T06:45:00.000Z",
  companyPhone: string | null = "014 00 00 00",
): ReadResult {
  const snapshot: OfflineSnapshot = {
    account: { id: "0b6f3c1e-8a2d-4f5b-9c7e-1a2b3c4d5e6f", name: "Kevin Wouters" },
    session: {
      tag: "5c2a8f10-6d4b-4a9e-b3c7-2e1f0a9b8c7d",
      startedAt: "2026-12-23T06:00:00.000Z",
      expiresAt: "2026-12-30T06:00:00.000Z",
    },
    serverTime: syncedAt,
    today: syncedAt.slice(0, 10),
    companyPhone,
    tasks,
    rejected: [],
  };
  return { status: "ready", snapshot: { ...snapshot, syncedAt } };
}

let listeners: SyncListeners;

/** Lets the store answer and the screen follow. */
const settle = () => act(() => vi.advanceTimersByTimeAsync(0));

async function open(hash = "#/", held: ReadResult = ready()) {
  window.location.hash = hash;
  h.read.mockResolvedValue(held);
  const view = render(<OfflinePage />);
  await settle();
  return view;
}

/** A navigation within the shell, as a tap on one of its links does. */
async function goTo(hash: string) {
  await act(async () => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

async function syncReports(result: "updated" | "failed") {
  await act(async () => listeners.onSync?.(result));
  await settle();
}

const bar = () => screen.getByRole("status");
const links = () => screen.getAllByRole("link").map((link) => link.getAttribute("href"));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.resetAllMocks();
  h.allowed = true;
  h.start.mockImplementation((_store, _account, given: SyncListeners) => {
    listeners = given;
    return h.stop;
  });
  vi.stubGlobal("scrollTo", vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.location.hash = "";
});

describe("T1 out of the saved copy", () => {
  it("lists the picked up tasks and those of today, each with a link within the shell", async () => {
    await open();

    expect(screen.getByRole("heading", { level: 1, name: "Mijn taken" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: "Bezig" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: "Vandaag · wo 23/12" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Te laat" })).not.toBeInTheDocument();
    expect(links()).toEqual(expect.arrayContaining(["#/taak/1041", "#/taak/1042"]));
    expect(screen.getByText("Opgepikt om 07:48")).toBeVisible();
    expect(screen.queryByText(/tik om af te melden/)).not.toBeInTheDocument();
    expect(
      screen.getByText("Taken voor morgen en later zie je als je weer verbinding hebt."),
    ).toBeVisible();
    expect(screen.getByText("Kevin Wouters")).toBeVisible();
  });

  it('calls the day of the last update "Vandaag", also a day later (A40)', async () => {
    vi.setSystemTime(new Date("2026-12-24T08:00:00.000Z"));
    await open("#/", ready([TODAY]));

    expect(screen.getByRole("heading", { level: 2, name: "Vandaag · wo 23/12" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Te laat" })).not.toBeInTheDocument();
  });

  it('shows the tab "Afgewerkt" as not available, and says why when it is opened', async () => {
    await open();
    const tab = screen.getByRole("link", { name: "Afgewerkt (niet zonder verbinding)" });
    expect(tab).toHaveAttribute("aria-disabled", "true");

    await goTo(tab.getAttribute("href")!);

    const heading = screen.getByRole("heading", { name: "Niet beschikbaar zonder verbinding" });
    expect(heading).toHaveFocus();
    expect(screen.queryByRole("heading", { name: "Bezig" })).not.toBeInTheDocument();
  });

  it("says that there are no tasks today", async () => {
    await open("#/", ready([]));
    expect(screen.getByText("Je hebt vandaag geen taken.")).toBeVisible();
    expect(screen.getByText("Nieuwe taken zie je als je weer verbinding hebt.")).toBeVisible();
  });

  it("says that nothing is saved on this phone yet, and starts no updates", async () => {
    await open("#/", { status: "empty" });
    expect(screen.getByRole("heading", { level: 1, name: "Mijn taken" })).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Er staan nog geen taken op deze gsm." }),
    ).toBeVisible();
    expect(screen.getByText(/Open de app een keer met verbinding/)).toBeVisible();
    expect(bar()).toHaveTextContent("Offline");
    expect(h.start).not.toHaveBeenCalled();
  });
});

describe("T2 out of the saved copy", () => {
  it("shows everything of the task, with links to call and to the maps app", async () => {
    await open("#/taak/1042");

    expect(screen.getByRole("heading", { level: 1, name: "Klant 1042" })).toBeVisible();
    expect(screen.getByText("Taak #1042")).toBeVisible();
    expect(screen.getByText("Toegewezen")).toBeVisible();
    expect(screen.getByText("Geschatte duur: 0u45")).toBeVisible();
    expect(screen.getByRole("link", { name: /Open in kaarten/ })).toHaveAttribute(
      "href",
      "https://www.google.com/maps/search/?api=1&query=Dorpsstraat+1%2C+2340+Vlimmeren",
    );
    expect(screen.getByRole("link", { name: /Bellen/ })).toHaveAttribute("href", "tel:014111111");
    expect(screen.getByText("Sleutel bij de buren", { exact: false })).toBeVisible();
    expect(screen.getByText(/Koelmiddel meten/)).toBeVisible();
    expect(screen.getByRole("link", { name: "← Mijn taken" })).toHaveAttribute("href", "#/");
    expect(screen.getByText("Oppikken en afmelden kan enkel met verbinding.")).toBeVisible();
    // No action on the task; the only button of the screen is "Uitloggen" in the header.
    expect(within(screen.getByRole("main")).queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows when a task was picked up", async () => {
    await open("#/taak/1041");
    expect(screen.getByText("Opgepikt om 07:48")).toBeVisible();
  });

  it.each(["#/taak/9999", "#/doorsturen"])("says that %s is not saved", async (hash) => {
    await open(hash);
    expect(
      screen.getByRole("heading", { name: /[Nn]iet beschikbaar zonder verbinding/ }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Terug naar mijn taken" })).toHaveAttribute(
      "href",
      "#/",
    );
  });
});

describe("the connection bar", () => {
  it("says that the phone is offline and when the data was updated", async () => {
    await open();
    expect(bar()).toHaveTextContent("Offline · bijgewerkt vandaag om 07:45");
    expect(bar()).toHaveTextContent("Wijzigingen van kantoor zie je pas");
  });

  it("warns for data of yesterday, with the number of the office", async () => {
    await open("#/", ready([TODAY], "2026-12-22T20:10:00.000Z"));
    expect(bar()).toHaveTextContent("Offline · Deze gegevens zijn van gisteren 21:10.");
    expect(within(bar()).getByRole("link", { name: "014 00 00 00" })).toHaveAttribute(
      "href",
      "tel:014000000",
    );
  });

  it("warns without a number when none is set", async () => {
    await open("#/", ready([TODAY], "2026-12-21T20:10:00.000Z", null));
    expect(bar()).toHaveTextContent("van ma 21/12 om 21:10");
    expect(bar()).toHaveTextContent("Maak verbinding of bel kantoor.");
  });

  it("goes away after a successful update, is read out, and the server goes first", async () => {
    await open();
    expect(h.requestSync).toHaveBeenCalledOnce();

    await syncReports("updated");

    expect(bar()).toHaveTextContent("Je bent weer online. Je taken zijn bijgewerkt.");
    expect(bar()).not.toHaveTextContent("Offline");
    expect(links()).toEqual(
      expect.arrayContaining(["/my-tasks/1042", "/my-tasks?tab=done", "/my-tasks"]),
    );
    expect(screen.queryByText(/Taken voor morgen en later/)).not.toBeInTheDocument();

    await goTo("#/taak/1042");
    expect(
      screen.getByRole("link", { name: "Taak openen om op te pikken of af te melden" }),
    ).toHaveAttribute("href", "/my-tasks/1042");
  });

  it("offers the real page for what is not saved, once there is a connection", async () => {
    await open("#/taak/9999");
    await syncReports("updated");
    expect(screen.getByRole("link", { name: "Openen" })).toHaveAttribute("href", "/my-tasks/9999");
    expect(screen.queryByText(/niet beschikbaar/)).not.toBeInTheDocument();
  });

  it("stays offline when the update fails", async () => {
    await open();
    await syncReports("failed");
    expect(bar()).toHaveTextContent("Offline · bijgewerkt vandaag om 07:45");
  });
});

describe("the page as it is served", () => {
  it("has a link to the app, and no data, while the store has not answered", () => {
    const html = renderToString(<OfflinePage />);
    expect(html).toContain('href="/my-tasks"');
    expect(html).toContain("Even geduld");
    expect(h.read).not.toHaveBeenCalled();
  });
});

describe("BT-O06: signing out in the shell", () => {
  const SIGNED_OUT = { level: 1, name: "Je bent uitgelogd." } as const;
  const clearMarker = () =>
    (document.cookie = "__Host-sign_out_pending=; Secure; Max-Age=0; Path=/");
  const setMarker = () => (document.cookie = "__Host-sign_out_pending=1; Secure; Path=/");

  beforeEach(() => {
    finishSignOut.mockResolvedValue({ isWiped: true });
  });

  afterEach(() => {
    clearMarker();
    window.history.replaceState(null, "", "/");
  });

  it("ignores ?signed-out without the marker or the flag: a link from outside changes nothing", async () => {
    window.history.replaceState(null, "", "/offline?signed-out");
    await open("#/", ready());
    expect(screen.getByText("Klant 1042")).toBeVisible();
    expect(finishSignOut).not.toHaveBeenCalled();
  });

  it.each([
    ["the flag", () => h.read.mockResolvedValue({ status: "signing-out" })],
    ["the marker cookie", setMarker],
    [
      "the marker cookie, on a device that keeps nothing",
      () => {
        h.allowed = false;
        setMarker();
      },
    ],
  ])("says that the user is signed out, with %s", async (_case, arrange) => {
    window.history.replaceState(null, "", "/offline?signed-out");
    arrange();
    render(<OfflinePage />);
    await settle();

    expect(screen.getByRole("heading", SIGNED_OUT)).toBeVisible();
    expect(screen.getByText(/Er staan geen taken of klantgegevens meer op deze gsm/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Uitloggen" })).not.toBeInTheDocument();
    expect(finishSignOut).toHaveBeenCalled();
    expect(h.start).not.toHaveBeenCalled();
  });

  it("shows nothing of the account while it leaves for that screen", async () => {
    window.history.replaceState(null, "", "/offline");
    setMarker();
    render(<OfflinePage />);
    await settle();

    expect(screen.queryByRole("heading", SIGNED_OUT)).not.toBeInTheDocument();
    expect(screen.getByText("Even geduld…")).toBeInTheDocument();
    expect(h.read).not.toHaveBeenCalled();
    expect(finishSignOut).toHaveBeenCalledOnce();
  });

  it("does not claim a wipe that failed", async () => {
    finishSignOut.mockResolvedValue({ isWiped: false });
    window.history.replaceState(null, "", "/offline?signed-out");
    setMarker();
    render(<OfflinePage />);
    await settle();

    expect(screen.getByRole("alert")).toHaveTextContent("De app kon het uitloggen niet afronden.");
    expect(screen.getByRole("alert")).not.toHaveTextContent("gewist");
  });

  it("keeps trying, also when the phone said online before the network worked", async () => {
    window.history.replaceState(null, "", "/offline?signed-out");
    setMarker();
    render(<OfflinePage />);
    await settle();
    finishSignOut.mockClear();

    await act(async () => vi.advanceTimersByTime(5000));
    expect(finishSignOut).toHaveBeenCalledOnce();
  });

  it("tries again when the connection is back", async () => {
    window.history.replaceState(null, "", "/offline?signed-out");
    setMarker();
    render(<OfflinePage />);
    await settle();
    finishSignOut.mockClear();

    await act(async () => window.dispatchEvent(new Event("online")));
    expect(finishSignOut).toHaveBeenCalledOnce();
  });

  it("notices the marker on return to the app, and stops following the store first", async () => {
    await open("#/", ready());
    setMarker();
    await act(async () => document.dispatchEvent(new Event("visibilitychange")));
    await settle();

    expect(h.stop).toHaveBeenCalledOnce();
    expect(h.close).toHaveBeenCalledOnce();
    expect(screen.queryByText("Klant 1042")).not.toBeInTheDocument();
  });

  it("leaves when the session is over by the clock of the phone", async () => {
    await open("#/", ready());
    await act(async () => listeners.onCheck?.({ status: "expired" }));
    expect(leaveEndedSession).toHaveBeenCalledExactlyOnceWith("expired_on_phone");
  });

  it("says that the session is over when an online page sent the technician here", async () => {
    await open("#/verlopen", { status: "empty" });
    expect(
      screen.getByRole("heading", { name: "Je sessie is verlopen. Meld je opnieuw aan." }),
    ).toBeVisible();
  });
});

describe("when the copy may not be shown", () => {
  it("says that the session is over, also when a later look finds nothing", async () => {
    await open("#/", ready());
    await act(async () => listeners.onCheck?.({ status: "expired" }));
    h.read.mockResolvedValue({ status: "empty" });
    await syncReports("failed");

    expect(
      screen.getByRole("heading", { name: "Je sessie is verlopen. Meld je opnieuw aan." }),
    ).toBeVisible();
    expect(screen.queryByText("Klant 1042")).not.toBeInTheDocument();
  });

  it.each([
    ["storage that fails", () => h.read.mockRejectedValue(new Error("blocked"))],
    ["a device that keeps nothing", () => (h.allowed = false)],
  ])("shows no data with %s", async (_case, arrange) => {
    arrange();
    render(<OfflinePage />);
    await settle();

    expect(screen.getByRole("heading", { level: 1, name: "Geen verbinding" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Opnieuw proberen" })).toHaveAttribute(
      "href",
      "/my-tasks",
    );
    expect(h.start).not.toHaveBeenCalled();
  });

  it("stops and closes the store when the page goes", async () => {
    const { unmount } = await open();
    unmount();
    expect(h.stop).toHaveBeenCalledOnce();
    expect(h.close).toHaveBeenCalledOnce();
  });
});
