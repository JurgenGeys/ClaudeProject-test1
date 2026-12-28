import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PriceListItem } from "@/lib/invoicing/price-list";

vi.mock("server-only", () => ({}));
const actions = vi.hoisted(() => ({
  savePriceVersion: vi.fn(),
  createMaterial: vi.fn(),
  updateMaterial: vi.fn(),
  deactivateMaterial: vi.fn(),
  reactivateMaterial: vi.fn(),
}));
vi.mock("./actions", () => actions);

import { PriceListScreen } from "./price-list-screen";

// The radio buttons of Radix measure themselves; jsdom has no `ResizeObserver`.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

function item(values: Partial<PriceListItem>): PriceListItem {
  return {
    id: values.description ?? "rate",
    description: "Arbeid",
    unit: "hour",
    articleCode: null,
    isActive: true,
    version: "v",
    current: null,
    planned: null,
    history: [],
    ...values,
  };
}

const RATE = item({});
const FILTER = item({ description: "Filter binnenunit", unit: "piece", articleCode: "F-01" });
const PIPE = item({ description: "Koperleiding", unit: "meter" });
const OLD = item({ description: "Koelmiddel R410A", unit: "kilogram", isActive: false });

const show = (materials: PriceListItem[], rate = RATE) =>
  render(<PriceListScreen rate={rate} materials={materials} defaultValidFrom="2027-01-14" />);

describe("F1 price list", () => {
  it("shows the empty states without a rate and without materials", () => {
    show([]);
    expect(screen.getByText(/Er is nog geen uurtarief\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Uurtarief instellen" })).toBeInTheDocument();
    expect(screen.getByText(/Er staan nog geen materialen in de lijst\./)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Materiaal toevoegen" })).toHaveLength(1);
  });

  it("counts the two tabs and searches in description and article code", () => {
    show([FILTER, PIPE, OLD]);
    expect(screen.getByRole("tab", { name: "Actief (2)" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Uitgeschakeld (1)" })).toBeInTheDocument();
    const table = () => screen.getByRole("table", { name: "Materialen" });

    fireEvent.change(screen.getByLabelText("Zoeken"), { target: { value: "f-01" } });
    expect(within(table()).getByText("Filter binnenunit")).toBeInTheDocument();
    expect(within(table()).queryByText("Koperleiding")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Zoeken"), { target: { value: "xyz" } });
    expect(screen.getByText("Geen materiaal gevonden voor 'xyz'.")).toBeInTheDocument();
  });

  it("US-62 AC-9: shows the question for € 0,00 and sends the confirmation only after it", async () => {
    actions.savePriceVersion.mockImplementation(async (_previous: unknown, data: FormData) =>
      data.get("confirmZero") === "1"
        ? { ok: true, message: "bewaard" }
        : { ok: false, fieldErrors: {}, confirmZero: true },
    );
    show([]);
    fireEvent.click(screen.getByRole("button", { name: "Uurtarief instellen" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Nieuw uurtarief/), { target: { value: "0" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Bewaren" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Een uurtarief van € 0,00 betekent dat alle arbeid gratis aangerekend wordt. Toch bewaren?",
    );
    expect(within(dialog).getByRole("button", { name: "Terug" })).toHaveFocus();

    fireEvent.click(within(dialog).getByRole("button", { name: "Terug" }));
    expect(within(dialog).queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Bewaren" }));
    fireEvent.click(await within(dialog).findByRole("button", { name: "Toch bewaren" }));

    expect(await screen.findByText("bewaard")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  const RECORD = {
    id: "p1",
    validFrom: "2027-01-01",
    unitPriceCents: 1250,
    createdAt: new Date("2026-12-28T09:00:00Z"),
    createdByName: "Sofie Peeters",
  };
  const PRICED = item({
    description: "Filter binnenunit",
    unit: "piece",
    current: RECORD,
    planned: { ...RECORD, id: "p2", validFrom: "2027-03-01", unitPriceCents: 1310 },
    history: [RECORD],
  });
  const row = () => within(screen.getByRole("table", { name: "Materialen" }));

  it("US-74 AC-2: shows each price with its date, person and moment", () => {
    show([PRICED]);
    expect(row().getByText("vanaf ma 01/03/2027: € 13,10")).toBeInTheDocument();
    fireEvent.click(row().getByRole("button", { name: "Prijsgeschiedenis" }));
    const dialog = screen.getByRole("dialog", { name: "Prijsgeschiedenis: Filter binnenunit" });
    expect(dialog).toHaveTextContent("€ 12,50");
    expect(dialog).toHaveTextContent("vr 01/01/2027");
    expect(dialog).toHaveTextContent("ma 28/12/2026 10:00 door Sofie Peeters");
    fireEvent.click(within(dialog).getByRole("button", { name: "Sluiten" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    ["Prijs wijzigen", "Bewaren", "savePriceVersion"],
    ["Bewerken", "Bewaren", "updateMaterial"],
    ["Uitschakelen", "Uitschakelen", "deactivateMaterial"],
  ] as const)("sends the item of the row with %s", async (button, submit, action) => {
    actions[action].mockResolvedValue({ ok: true, message: `${action} gelukt` });
    show([PRICED]);
    fireEvent.click(row().getByRole("button", { name: button }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: submit }));
    expect(await screen.findByText(`${action} gelukt`)).toBeInTheDocument();
    const data = actions[action].mock.lastCall![1] as FormData;
    expect(data.get("id")).toBe("Filter binnenunit");
    expect(data.get("version")).toBe("v");
  });

  it("switches a material on again from the tab Uitgeschakeld", async () => {
    actions.reactivateMaterial.mockResolvedValue({ ok: true, message: "weer aan" });
    show([OLD]);
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Uitgeschakeld (1)" }));
    fireEvent.click(row().getByRole("button", { name: "Inschakelen" }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Inschakelen" }),
    );
    expect(await screen.findByText("weer aan")).toBeInTheDocument();
  });

  it("US-62 AC-8: shows the messages under the fields of a new material and keeps what was typed", async () => {
    actions.createMaterial.mockResolvedValue({
      ok: false,
      fieldErrors: { unit: "Kies een eenheid.", price: "Vul een prijs in." },
    });
    show([]);
    fireEvent.click(screen.getByRole("button", { name: "Materiaal toevoegen" }));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByLabelText(/Omschrijving/), { target: { value: "Pomp" } });
    fireEvent.click(dialog.getByRole("button", { name: "Bewaren" }));
    expect(await dialog.findByText("Vul een prijs in.")).toBeInTheDocument();
    expect(dialog.getByText("Kies een eenheid.")).toBeInTheDocument();
    expect(dialog.getByLabelText(/Omschrijving/)).toHaveValue("Pomp");
  });

  it("shows the message of a changed list with a button to reload", async () => {
    actions.deactivateMaterial.mockResolvedValue({
      ok: false,
      fieldErrors: {},
      formError: "De prijslijst is intussen gewijzigd. Bekijk ze opnieuw.",
      reload: true,
    });
    show([PRICED]);
    fireEvent.click(row().getByRole("button", { name: "Uitschakelen" }));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Uitschakelen" }));
    expect(await dialog.findByRole("button", { name: "Pagina herladen" })).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "Annuleren" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
