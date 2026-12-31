import { describe, expect, it } from "vitest";

import { quantityLabel } from "@/lib/invoicing/labels";

import { addMaterial, canStep, materialsField, type ChosenMaterial } from "./material-lines";

const filter = {
  priceItemId: "f1",
  description: "Filter",
  unit: "piece" as const,
  quantityHundredths: 200,
};
const line: ChosenMaterial = { ...filter, key: "a" };

describe("the materials of T3", () => {
  it.each([
    [100, "piece", "1 stuk"],
    [200, "piece", "2 stuks"],
    [150, "meter", "1,5 meter"],
    [25, "kilogram", "0,25 kg"],
  ] as const)("US-60 AC-1: writes %i %s as %j", (quantity, unit, text) => {
    expect(quantityLabel(quantity, unit)).toBe(text);
  });

  it("US-60 AC-1: counts the same material up on its line", () => {
    expect(addMaterial([line], filter, "b")).toEqual([{ ...line, quantityHundredths: 400 }]);
  });

  it("gives every 'ander materiaal' a line of its own", () => {
    const other = { ...filter, priceItemId: null };
    expect(addMaterial([{ ...other, key: "a" }], other, "b")).toHaveLength(2);
  });

  it("US-60 AC-4: does not count up past 999,99", () => {
    expect(addMaterial([line], { ...filter, quantityHundredths: 99_900 }, "b")).toBe(
      "Het aantal mag hoogstens 999,99 zijn.",
    );
  });

  it("refuses a 31st line, but still counts up", () => {
    const full = Array.from({ length: 30 }, (_, index) => ({
      ...line,
      key: String(index),
      priceItemId: `f${index}`,
    }));
    expect(addMaterial(full, { ...filter, priceItemId: "new" }, "x")).toMatch(/hoogstens 30/);
    expect(addMaterial(full, { ...filter, priceItemId: "f3" }, "x")).toHaveLength(30);
  });

  it("US-60 AC-4: never steps to zero or past the maximum", () => {
    expect(canStep(100, -100)).toBe(false);
    expect(canStep(150, -100)).toBe(true);
    expect(canStep(99_999, 100)).toBe(false);
  });

  it("US-60 AC-5: sends what and how much, nothing else", () => {
    expect(
      JSON.parse(
        materialsField([
          line,
          { ...line, key: "b", priceItemId: null, description: "Bocht", quantityHundredths: 150 },
        ]),
      ),
    ).toEqual([
      { priceItemId: "f1", quantity: "2" },
      { description: "Bocht", unit: "piece", quantity: "1,5" },
    ]);
  });
});
