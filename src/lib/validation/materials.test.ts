import { describe, expect, it } from "vitest";

import { parseMaterials } from "./materials";

const ID = "7b1f8a52-2f0e-4f0c-9d0a-0d6f4c0a1b11";
const listed = (quantity: string) => JSON.stringify([{ priceItemId: ID, quantity }]);
const free = (fields: Record<string, unknown>) =>
  JSON.stringify([{ description: "Bocht", unit: "piece", quantity: "1", ...fields }]);

const message = (value: string) => {
  const parsed = parseMaterials(value);
  return parsed.ok || parsed.kind !== "field" ? null : parsed.message;
};

describe("parseMaterials", () => {
  it("US-60 AC-3: no field, an empty field and an empty list all mean no materials", () => {
    for (const value of [null, "", "[]"]) {
      expect(parseMaterials(value)).toEqual({ ok: true, materials: [] });
    }
  });

  it.each([
    ["1", 100],
    ["1,5", 150],
    ["0.25", 25],
    ["999,99", 99_999],
  ])("US-60 AC-4: reads the quantity %j as %i hundredths", (quantity, hundredths) => {
    expect(parseMaterials(listed(quantity))).toEqual({
      ok: true,
      materials: [{ priceItemId: ID, quantityHundredths: hundredths }],
    });
  });

  it.each([
    ["", "Vul een aantal groter dan 0 in."],
    ["0", "Vul een aantal groter dan 0 in."],
    ["-1", "Vul een aantal groter dan 0 in."],
    ["twee", "Vul een aantal groter dan 0 in."],
    ["1,255", "Gebruik hoogstens 2 cijfers na de komma."],
    ["1000", "Het aantal mag hoogstens 999,99 zijn."],
  ])("US-60 AC-4: refuses the quantity %j", (quantity, expected) => {
    expect(message(listed(quantity))).toBe(expected);
  });

  it.each([
    [{ description: "  " }, "Beschrijf het materiaal."],
    [
      { description: "x".repeat(201) },
      "De omschrijving is te lang. Houd het korter dan 200 tekens.",
    ],
    [{ description: "regel\neen" }, "Gebruik geen speciale tekens."],
    [{ unit: "hour" }, "Kies een eenheid."],
  ])("checks 'ander materiaal' on the server: %j", (fields, expected) => {
    expect(message(free(fields))).toBe(expected);
  });

  it("drops anything else a line carries, such as a price", () => {
    expect(parseMaterials(free({ unitPriceCents: 500 }))).toEqual({
      ok: true,
      materials: [{ description: "Bocht", unit: "piece", quantityHundredths: 100 }],
    });
  });

  it("takes at most 30 lines", () => {
    const lines = (count: number) =>
      JSON.stringify(
        Array.from({ length: count }, () => ({
          description: "Bocht",
          unit: "piece",
          quantity: "1",
        })),
      );
    expect(parseMaterials(lines(30)).ok).toBe(true);
    expect(message(lines(31))).toMatch(/hoogstens 30 materialen/);
  });

  it.each([
    "{}",
    "geen json",
    "[1]",
    "[null]",
    JSON.stringify([
      { priceItemId: ID, quantity: "1" },
      { priceItemId: ID, quantity: "2" },
    ]),
  ])("answers %j as a form that the page did not make", (value) => {
    expect(parseMaterials(value)).toEqual({ ok: false, kind: "invalid-form" });
  });
});
