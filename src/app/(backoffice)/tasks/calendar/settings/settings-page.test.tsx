import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const checkRoleAccess = vi.fn();
vi.mock("@/lib/auth/role-access", () => ({ checkRoleAccess: () => checkRoleAccess() }));
const getDepot = vi.fn();
vi.mock("@/lib/planning/depot", () => ({ getDepot: () => getDepot() }));
const listTechnicianStartTimes = vi.fn();
vi.mock("@/lib/planning/start-times", () => ({
  listTechnicianStartTimes: () => listTechnicianStartTimes(),
}));
const saveDepot = vi.fn();
const saveTechnicianStartTimes = vi.fn();
vi.mock("./actions", () => ({
  saveDepot: (...args: unknown[]) => saveDepot(...args),
  saveTechnicianStartTimes: (...args: unknown[]) => saveTechnicianStartTimes(...args),
}));

import DepotSettingsPage from "./page";

const DRIES = {
  id: "11111111-1111-4111-8111-111111111111",
  fullName: "Dries Vermeulen",
  invited: false,
  startTime: "07:30",
  deviations: [],
};
const YANA = {
  id: "22222222-2222-4222-8222-222222222222",
  fullName: "Yana Willems",
  invited: true,
  startTime: null,
  deviations: [],
};
const DEPOT = {
  street: "Industriepark 7",
  postalCode: "2300",
  city: "Turnhout",
  version: "2026-12-23T10:00:00.123456Z",
};
const NO_DEPOT = /^Stel het adres van het depot in/;

beforeEach(() => {
  vi.resetAllMocks();
  checkRoleAccess.mockResolvedValue({ kind: "allowed" });
  getDepot.mockResolvedValue(DEPOT);
  listTechnicianStartTimes.mockResolvedValue([DRIES, YANA]);
});

describe("B9 Depot en startuur", () => {
  it("reads nothing for somebody without access", async () => {
    checkRoleAccess.mockResolvedValue({ kind: "forbidden" });
    expect(await DepotSettingsPage()).toBeNull();
    expect(getDepot).not.toHaveBeenCalled();
    expect(listTechnicianStartTimes).not.toHaveBeenCalled();
  });

  it("shows the saved depot and the start times, with a hint where none is set", async () => {
    render(await DepotSettingsPage());
    expect(screen.getByLabelText(/^Straat en nummer/)).toHaveValue("Industriepark 7");
    expect(screen.getByLabelText("Standaard startuur van Dries Vermeulen")).toHaveValue("07:30");
    const yana = screen.getByRole("rowheader", { name: "Yana Willems (uitgenodigd)" });
    expect(within(yana.closest("tr")!).getByText(/^Nog niet ingesteld/)).toBeInTheDocument();
    expect(screen.queryByText(NO_DEPOT)).not.toBeInTheDocument();
  });

  it("BT-K07: lists the days with another start time, with a link to that day", async () => {
    listTechnicianStartTimes.mockResolvedValue([
      { ...DRIES, deviations: [{ day: "2026-11-26", startTime: "09:00" }] },
      YANA,
    ]);
    render(await DepotSettingsPage());
    expect(screen.getByRole("columnheader", { name: "Afwijkingen" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "do 26/11: 09:00" })).toHaveAttribute(
      "href",
      `/tasks/calendar?date=2026-11-26&technician=${DRIES.id}`,
    );
    const yana = screen.getByRole("rowheader", { name: "Yana Willems (uitgenodigd)" });
    expect(within(yana.closest("tr")!).getByText("geen")).toBeInTheDocument();
  });

  it("asks for the depot when there is none and links to Techniekers when nobody is there", async () => {
    getDepot.mockResolvedValue(null);
    listTechnicianStartTimes.mockResolvedValue([]);
    render(await DepotSettingsPage());
    expect(screen.getByText(NO_DEPOT)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Gemeente/)).toHaveValue("");
    expect(screen.getByText("Er zijn nog geen techniekers.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Naar Techniekers" })).toHaveAttribute(
      "href",
      "/technicians",
    );
    expect(screen.queryByRole("button", { name: "Startuur bewaren" })).not.toBeInTheDocument();
  });

  it("puts the messages of a refused save under the fields and focuses the summary", async () => {
    saveTechnicianStartTimes.mockResolvedValue({
      ok: false,
      fieldErrors: { [YANA.id]: "Kies een uur per kwartier, bv. 07:30 of 07:45." },
    });
    render(await DepotSettingsPage());
    fireEvent.click(screen.getByRole("button", { name: "Startuur bewaren" }));

    const summary = await screen.findByText("Er is niets bewaard. Kijk het gemarkeerde veld na.");
    // The focus moves in an effect, which React can run after the text is already on the page.
    await waitFor(() => expect(summary.closest("[tabindex='-1']")).toHaveFocus());
    const field = screen.getByLabelText("Standaard startuur van Yana Willems");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription(/per kwartier/);
  });

  it("offers a reload when the settings changed meanwhile, and confirms a save", async () => {
    saveDepot.mockResolvedValueOnce({
      ok: false,
      fieldErrors: {},
      formError: "Deze instellingen zijn intussen gewijzigd. Bekijk ze opnieuw.",
      reload: true,
    });
    saveDepot.mockResolvedValueOnce({ ok: true, message: "Depot bewaard." });
    render(await DepotSettingsPage());
    const save = screen.getByRole("button", { name: "Depot bewaren" });

    fireEvent.click(save);
    expect(await screen.findByRole("button", { name: "Pagina herladen" })).toBeInTheDocument();

    fireEvent.click(save);
    expect(await screen.findByRole("status")).toHaveTextContent("Depot bewaard.");
  });
});
