import { describe, expect, it } from "vitest";

import {
  parseMaterialChange,
  parseNewMaterial,
  parseNewPrice,
  priceItemIdOf,
  priceItemVersionOf,
} from "./price-list";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  return data;
}

const PRICE = { price: "12,50", validFrom: "2027-01-01" };
const MATERIAL = { ...PRICE, description: "Filter binnenunit", unit: "piece" };

describe("price list forms", () => {
  it.each([
    ["-0,01", "Een prijs kan niet negatief zijn."],
    ["10000,01", "De prijs mag hoogstens € 10 000,00 zijn."],
    ["12,505", "Gebruik hoogstens 2 cijfers na de komma."],
    ["", "Vul een prijs in."],
  ])("US-62 AC-8: refuses the price %j for the rate and for a material", (price, message) => {
    for (const parsed of [
      parseNewPrice(form({ ...PRICE, price })),
      parseNewMaterial(form({ ...MATERIAL, price })),
    ]) {
      expect(parsed).toEqual({ ok: false, fieldErrors: { price: message } });
    }
  });

  it.each([
    ["0", 0],
    ["0,00", 0],
    ["10 000,00", 1_000_000],
  ])("US-62 AC-8: accepts the price %j", (price, cents) => {
    expect(parseNewPrice(form({ ...PRICE, price }))).toMatchObject({
      ok: true,
      data: { price: cents },
    });
  });

  it.each(["", "2027-02-30", "0027-01-01", "2101-01-01"])(
    "asks for a date 'geldig vanaf' for %j",
    (validFrom) => {
      expect(parseNewPrice(form({ ...PRICE, validFrom }))).toEqual({
        ok: false,
        fieldErrors: { validFrom: "Kies een datum 'geldig vanaf'." },
      });
    },
  );

  it("reports every missing field of a new material at once", () => {
    expect(parseNewMaterial(form({}))).toEqual({
      ok: false,
      fieldErrors: {
        description: "Vul een omschrijving in.",
        unit: "Kies een eenheid.",
        price: "Vul een prijs in.",
        validFrom: "Kies een datum 'geldig vanaf'.",
      },
    });
  });

  it("never takes the unit of the hourly rate for a material", () => {
    expect(parseNewMaterial(form({ ...MATERIAL, unit: "hour" }))).toEqual({
      ok: false,
      fieldErrors: { unit: "Kies een eenheid." },
    });
  });

  it("limits the description and the article code and refuses control characters", () => {
    expect(
      parseMaterialChange(form({ description: "x".repeat(201), articleCode: "y".repeat(51) })),
    ).toEqual({
      ok: false,
      fieldErrors: {
        description: "De omschrijving is te lang. Houd het korter dan 200 tekens.",
        articleCode: "De artikelcode is te lang. Houd ze korter dan 50 tekens.",
      },
    });
    expect(parseMaterialChange(form({ description: "a\tb", articleCode: "c\u0000" }))).toEqual({
      ok: false,
      fieldErrors: {
        description: "Gebruik geen speciale tekens.",
        articleCode: "Gebruik geen speciale tekens.",
      },
    });
  });

  it("trims, turns an empty article code into none and ignores other fields", () => {
    expect(
      parseMaterialChange(
        form({ description: " Filter ", articleCode: " ", unit: "meter", price: "1" }),
      ),
    ).toEqual({ ok: true, data: { description: "Filter", articleCode: null } });
  });

  it("only takes a UUID as id and the version format of the page", () => {
    const id = "6f1c1c7e-4f55-4c3b-9d33-0a5b0f2a9c11";
    const version = "2026-12-17T20:18:36.123456Z";
    expect(priceItemIdOf(form({ id }))).toBe(id);
    expect(priceItemVersionOf(form({ version }))).toBe(version);
    expect(priceItemIdOf(form({ id: "1 or 1=1" }))).toBeNull();
    expect(priceItemVersionOf(form({ version: "yesterday" }))).toBeNull();
  });
});
