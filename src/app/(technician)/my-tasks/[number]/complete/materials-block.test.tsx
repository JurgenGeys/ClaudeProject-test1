import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { search } = vi.hoisted(() => ({ search: vi.fn() }));
vi.mock("../../actions", () => ({ searchMaterialsForCompletion: search }));

import type { ChosenMaterial } from "./material-lines";
import { MaterialsBlock } from "./materials-block";

const outerSubmit = vi.fn();

function Form() {
  const [lines, setLines] = useState<ChosenMaterial[]>([]);
  return (
    <form onSubmit={outerSubmit}>
      <MaterialsBlock lines={lines} onChange={setLines} />
    </form>
  );
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const field = () => document.querySelector<HTMLInputElement>('input[name="materials"]')!;

async function open() {
  render(<Form />);
  fireEvent.click(button("+ Materiaal toevoegen"));
}

async function type(text: string) {
  fireEvent.change(screen.getByLabelText("Zoek materiaal"), { target: { value: text } });
  await act(() => vi.advanceTimersByTimeAsync(400));
}

beforeEach(() => {
  vi.useFakeTimers();
  search.mockResolvedValue({
    ok: true,
    materials: [{ id: "f1", description: "Koperleiding", unit: "meter" }],
    hasMore: false,
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe("T3: the block Materialen", () => {
  it("US-05 AC-7, US-60 AC-6: searches from 2 letters, then shows description and unit", async () => {
    await open();
    await type("k");
    expect(search).not.toHaveBeenCalled();
    await type("ko");
    expect(search).toHaveBeenCalledWith("ko");
    expect(button(/Koperleiding/)).toHaveTextContent("per meter");
  });

  it("US-60 AC-1: adds the material with its quantity, without sending the form of T3", async () => {
    await open();
    await type("koper");
    fireEvent.click(button(/Koperleiding/));
    fireEvent.change(screen.getByLabelText(/^Aantal/, { selector: "input" }), {
      target: { value: "1,5" },
    });
    fireEvent.click(button("Toevoegen"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("1,5 meter")).toBeInTheDocument();
    expect(JSON.parse(field().value)).toEqual([{ priceItemId: "f1", quantity: "1,5" }]);
    expect(outerSubmit).not.toHaveBeenCalled();

    fireEvent.click(button("Eén meer: Koperleiding"));
    expect(screen.getByText("2,5 meter")).toBeInTheDocument();
    fireEvent.click(button("Verwijderen: Koperleiding"));
    expect(screen.getByText("Nog geen materialen.")).toBeInTheDocument();
  });

  it("US-60 AC-4: shows the message under a wrong quantity and adds nothing", async () => {
    await open();
    await type("koper");
    fireEvent.click(button(/Koperleiding/));
    fireEvent.change(screen.getByLabelText(/^Aantal/, { selector: "input" }), {
      target: { value: "0" },
    });
    fireEvent.click(button("Toevoegen"));
    expect(screen.getByText("Vul een aantal groter dan 0 in.")).toBeInTheDocument();
    expect(field().value).toBe("[]");
  });

  it("takes 'ander materiaal' only with a description and a unit", async () => {
    await open();
    fireEvent.click(button("Staat het er niet bij? Ander materiaal"));
    fireEvent.click(button("Toevoegen"));
    expect(screen.getByText("Beschrijf het materiaal.")).toBeInTheDocument();
    expect(screen.getByText("Kies een eenheid.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Omschrijving/), { target: { value: "Bocht 1/4" } });
    fireEvent.click(screen.getByRole("radio", { name: "stuk" }));
    fireEvent.click(button("Eén meer"));
    fireEvent.click(button("Toevoegen"));
    expect(screen.getByText("2 stuks")).toBeInTheDocument();
    expect(screen.getByText("Ander materiaal")).toBeInTheDocument();
    expect(JSON.parse(field().value)).toEqual([
      { description: "Bocht 1/4", unit: "piece", quantity: "2" },
    ]);
  });

  it("US-60 AC-6: says under the list that there are more results (#409)", async () => {
    const more = "Er zijn meer resultaten. Typ meer letters.";
    await open();
    await type("ko");
    expect(screen.queryByText(more)).toBeNull();
    search.mockResolvedValueOnce({ ok: true, materials: [], hasMore: true });
    await type("kop");
    expect(screen.getByText(more)).toHaveAttribute("role", "status");
  });

  it("says when nothing is found or the search fails", async () => {
    search.mockResolvedValueOnce({ ok: true, materials: [], hasMore: false });
    await open();
    await type("zzz");
    expect(screen.getByText(/Niets gevonden voor 'zzz'/)).toBeInTheDocument();
    search.mockRejectedValueOnce(new TypeError("offline"));
    await type("zzzz");
    expect(screen.getByText(/Zoeken is niet gelukt/)).toBeInTheDocument();
  });
});
