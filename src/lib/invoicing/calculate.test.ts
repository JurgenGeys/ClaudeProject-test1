import { describe, expect, it } from "vitest";

import { calculateLines, calculateTotals, type MaterialInput, type TaskInput } from "./calculate";

function material(
  quantityHundredths: number,
  unitPriceCents: number | null,
  overrides: Partial<MaterialInput> = {},
): MaterialInput {
  return {
    source: "list",
    description: "Materiaal",
    unit: "piece",
    quantityHundredths,
    unitPriceCents,
    ...overrides,
  };
}

function task(overrides: Partial<TaskInput> = {}): TaskInput {
  return {
    workedMinutes: 60,
    correctedMinutes: null,
    hourlyRateCents: 6000,
    materials: [],
    ...overrides,
  };
}

function calculate(input: TaskInput) {
  const lines = calculateLines(input);
  return { lines, totals: calculateTotals(lines) };
}

// The worked examples of the design (chapter 6). R6 belongs to the price lookup of BT-F02.
const examples = [
  {
    name: "R1",
    input: task({ workedMinutes: 90, materials: [material(200, 1250)] }),
    amounts: [9000, 2500],
    totals: [11_500, 2415, 13_915],
  },
  {
    name: "R2",
    input: task({
      workedMinutes: 15,
      hourlyRateCents: 5555,
      materials: [material(150, 1233, { unit: "meter" })],
    }),
    amounts: [1389, 1850],
    totals: [3239, 680, 3919],
  },
  {
    name: "R3",
    input: task({
      workedMinutes: 45,
      materials: [material(150, 1233, { unit: "meter" }), material(200, 420)],
    }),
    amounts: [4500, 1850, 840],
    totals: [7190, 1510, 8700],
  },
  {
    name: "R4",
    input: task({ materials: [material(100, 0)] }),
    amounts: [6000, 0],
    totals: [6000, 1260, 7260],
  },
  {
    name: "R5",
    input: task({ workedMinutes: 45, materials: [material(100, 975)] }),
    amounts: [4500, 975],
    totals: [5475, 1150, 6625],
  },
];

describe("US-63 AC-1, AC-2, AC-4: worked examples of the design", () => {
  it.each(examples)("$name", ({ input, amounts, totals: [subtotal, vat, total] }) => {
    const { lines, totals } = calculate(input);

    expect(lines.map((line) => line.amountCents)).toEqual(amounts);
    expect(totals).toEqual({
      subtotalCents: subtotal,
      vatRateBasisPoints: 2100,
      vatCents: vat,
      totalCents: total,
    });
  });
});

describe("US-63 AC-1: one labour line and one line per material", () => {
  it("gives Arbeid 1,5 uur and Materiaal 2 stuks, using the corrected hours", () => {
    const lines = calculateLines(
      task({ workedMinutes: 60, correctedMinutes: 90, materials: [material(200, 1250)] }),
    );

    expect(lines).toEqual([
      {
        kind: "labour",
        description: "Arbeid",
        unit: "hour",
        quantityHundredths: 150,
        unitPriceCents: 6000,
        priceSource: "list",
        amountCents: 9000,
        isRemoved: false,
      },
      {
        kind: "material",
        description: "Materiaal",
        unit: "piece",
        quantityHundredths: 200,
        unitPriceCents: 1250,
        priceSource: "list",
        amountCents: 2500,
        isRemoved: false,
      },
    ]);
  });

  it("marks where a price comes from, and a missing price is not € 0,00", () => {
    const { lines, totals } = calculate(
      task({
        hourlyRateCents: null,
        materials: [
          material(100, 500, { source: "free" }),
          material(100, null, { source: "free" }),
          material(100, null),
          material(100, 0),
        ],
      }),
    );

    expect(lines.map((line) => [line.priceSource, line.amountCents])).toEqual([
      ["missing", null],
      ["free", 500],
      ["missing", null],
      ["missing", null],
      ["list", 0],
    ]);
    expect(totals).toBeNull();
  });
});

// US-63 AC-3 (always 21 % when the proposal is made) is proven in the run and in F4 (#387).
describe("US-63 AC-2: always 21 % VAT on the total", () => {
  it("computes the VAT once on the sum, not per line", () => {
    // Three lines of € 0,02: per line the VAT would be 0, on the sum of € 0,06 it is 1 cent.
    const line = { quantityHundredths: 100, unitPriceCents: 2, isRemoved: false };

    expect(calculateTotals([line, line, line])?.vatCents).toBe(1);
  });

  it("has no input for another rate or for reverse charge", () => {
    const withOtherRate = { ...task(), vatRateBasisPoints: 600, reverseCharge: true };

    expect(calculate(withOtherRate).totals).toMatchObject({
      vatRateBasisPoints: 2100,
      vatCents: 1260,
    });
  });
});

describe("US-63 AC-5: the hours are used as entered or corrected", () => {
  it("does not round up a quarter of an hour", () => {
    expect(calculateLines(task({ workedMinutes: 15 }))[0].quantityHundredths).toBe(25);
  });

  it("takes the correction, also when it is lower", () => {
    const [labour] = calculateLines(task({ workedMinutes: 120, correctedMinutes: 45 }));

    expect(labour.quantityHundredths).toBe(75);
    expect(labour.amountCents).toBe(4500);
  });
});

describe("US-63 AC-6: no travel, minimum or fixed fee", () => {
  it("charges only the quarter of an hour that was worked", () => {
    const { lines, totals } = calculate(task({ workedMinutes: 15 }));

    expect(lines.map((line) => line.kind)).toEqual(["labour"]);
    expect(totals?.subtotalCents).toBe(1500);
  });
});

describe("calculateTotals", () => {
  it("leaves out a struck line, also one without a price", () => {
    const lines = calculateLines(task({ materials: [material(100, null)] }));
    lines[1].isRemoved = true;

    expect(calculateTotals(lines)?.subtotalCents).toBe(6000);
  });

  it("is zero when every line is struck", () => {
    expect(calculateTotals([])).toMatchObject({ subtotalCents: 0, vatCents: 0, totalCents: 0 });
  });
});
