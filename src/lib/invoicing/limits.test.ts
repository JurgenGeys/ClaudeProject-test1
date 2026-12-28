import { describe, expect, it } from "vitest";

import { lineDescriptionSchema, quantitySchema, unitPriceSchema } from "./limits";

const firstMessage = (result: { error?: { issues: { message: string }[] } }) =>
  result.error?.issues[0]?.message;

describe("A85: unit price", () => {
  it.each([
    ["0", 0],
    ["€ 12,50", 1250],
    ["10000", 1_000_000],
  ])("accepts %j", (text, cents) => {
    expect(unitPriceSchema.parse(text)).toBe(cents);
  });

  it.each([
    ["", "Vul een prijs in."],
    ["gratis", "Vul een bedrag in, bv. 12,50."],
    ["1.250,00", "Schrijf duizendtallen zonder punt, bv. 1250,00."],
    [null, "Vul een prijs in."],
    ["-1", "Een prijs kan niet negatief zijn."],
    ["1,005", "Gebruik hoogstens 2 cijfers na de komma."],
    ["10000,01", "De prijs mag hoogstens € 10 000,00 zijn."],
    ["99999999999999999999", "De prijs mag hoogstens € 10 000,00 zijn."],
  ])("refuses %j", (text, message) => {
    expect(firstMessage(unitPriceSchema.safeParse(text))).toBe(message);
  });
});

describe("A85: quantity", () => {
  it.each([
    ["0,01", 1],
    ["1,5", 150],
    ["999,99", 99_999],
  ])("accepts %j", (text, hundredths) => {
    expect(quantitySchema.parse(text)).toBe(hundredths);
  });

  it.each([
    ["0", "Vul een aantal groter dan 0 in."],
    ["-2", "Vul een aantal groter dan 0 in."],
    ["", "Vul een aantal groter dan 0 in."],
    ["1000", "Het aantal mag hoogstens 999,99 zijn."],
    ["1,234", "Gebruik hoogstens 2 cijfers na de komma."],
  ])("refuses %j", (text, message) => {
    expect(firstMessage(quantitySchema.safeParse(text))).toBe(message);
  });
});

describe("A85: description of a line", () => {
  it("trims and accepts 200 characters", () => {
    expect(lineDescriptionSchema.parse(` ${"a".repeat(200)} `)).toBe("a".repeat(200));
  });

  it.each([
    ["   ", "Vul een omschrijving in."],
    ["a".repeat(201), "De omschrijving is te lang. Houd het korter dan 200 tekens."],
    ["bocht\u0000", "Gebruik geen speciale tekens."],
    ["twee\nregels", "Gebruik geen speciale tekens."],
  ])("refuses %j", (text, message) => {
    expect(firstMessage(lineDescriptionSchema.safeParse(text))).toBe(message);
  });
});
