import { render, screen, within } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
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
  render(<PriceListScreen rate={rate} materials={materials} today="2027-01-14" />);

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
});
