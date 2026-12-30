import { describe, expect, it } from "vitest";

import {
  lineAmountCents,
  minutesToHundredths,
  parseDecimalToHundredths,
  formatEuro,
  parseEuroToCents,
  vatCents,
  formatQuantity,
} from "./money";

describe("US-63 AC-4: rounding to the cent, half a cent up", () => {
  it.each([
    [25, 5555, 1389], // 13,8875
    [150, 1233, 1850], // 18,495: exactly half a cent goes up
    [1, 49, 0],
    [1, 50, 1],
    [99_999, 1_000_000, 999_990_000],
  ])("line of %i hundredths at %i cents is %i cents", (quantity, price, amount) => {
    expect(lineAmountCents(quantity, price)).toBe(amount);
  });

  it.each([
    [3239, 680], // 6,8019
    [50, 11], // 0,105: exactly half a cent goes up
    [0, 0],
    [99_999_000_000, 20_999_790_000],
  ])("VAT on %i cents is %i cents", (subtotal, vat) => {
    expect(vatCents(subtotal)).toBe(vat);
  });

  it("refuses negative and fractional amounts", () => {
    expect(() => lineAmountCents(-100, 500)).toThrow(RangeError);
    expect(() => lineAmountCents(100, -500)).toThrow(RangeError);
    expect(() => lineAmountCents(1.5, 500)).toThrow(RangeError);
    expect(() => vatCents(10.5)).toThrow(RangeError);
    expect(() => vatCents(-1)).toThrow(RangeError);
  });
});

describe("US-63 AC-5: hours without rounding", () => {
  it.each([
    [15, 25],
    [45, 75],
    [90, 150],
    [960, 1600],
  ])("%i minutes are %i hundredths of an hour", (minutes, hundredths) => {
    expect(minutesToHundredths(minutes)).toBe(hundredths);
  });

  it("refuses minutes that are not a whole quarter instead of rounding them", () => {
    expect(() => minutesToHundredths(20)).toThrow(RangeError);
    expect(() => minutesToHundredths(-15)).toThrow(RangeError);
  });
});

describe("parseEuroToCents", () => {
  it.each([
    ["12,50", 1250],
    ["12.50", 1250],
    ["€ 12,50", 1250],
    [" €12,5 ", 1250],
    ["€\u00a012", 1200],
    ["0", 0],
    ["0,07", 7],
    ["0,29", 29], // 0.29 * 100 is not 29 in floating point
    ["10000,00", 1_000_000],
  ])("reads %j as %i cents", (text, hundredths) => {
    expect(parseEuroToCents(text)).toEqual({ ok: true, hundredths });
  });

  it.each([
    ["", "empty"],
    ["€ ", "empty"],
    ["abc", "invalid"],
    ["12,", "invalid"],
    [",50", "invalid"],
    ["1e3", "invalid"],
    ["12 50", "invalid"],
    ["1\t250", "invalid"],
    ["1\n250", "invalid"],
    ["1 2500", "invalid"],
    ["12 €", "invalid"],
    ["-1", "negative"],
    ["€ -0,50", "negative"],
    ["12,505", "too_many_decimals"],
    ["1,250", "too_many_decimals"],
    ["0.125", "too_many_decimals"],
    ["1.250", "thousands_point"],
    ["1.250,00", "thousands_point"],
    ["€ 10.000,00", "thousands_point"],
    ["99999999999999999999", "too_large"],
  ])("refuses %j (%s)", (text, reason) => {
    expect(parseEuroToCents(text)).toEqual({ ok: false, reason });
  });

  it.each([
    ["10 000,00", 1_000_000],
    ["€\u00a01\u00a0250,50", 125_050],
    ["1 250", 125_000],
    ["1\u202f250", 125_000],
  ])("accepts thousands grouped with spaces: %j (#386)", (text, hundredths) => {
    expect(parseEuroToCents(text)).toEqual({ ok: true, hundredths });
  });

  it.each([
    [0, "€\u00a00,00"],
    [5, "€\u00a00,05"],
    [123_456, "€\u00a01\u00a0234,56"],
    [1_000_000, "€\u00a010\u00a0000,00"],
  ])("formats %i cents as %j, which it reads back", (cents, text) => {
    expect(formatEuro(cents)).toBe(text);
    expect(parseEuroToCents(text)).toEqual({ ok: true, hundredths: cents });
  });

  it("accepts the euro sign only for amounts", () => {
    expect(parseDecimalToHundredths("€ 2")).toEqual({ ok: false, reason: "invalid" });
  });
});

describe("formatQuantity", () => {
  it.each([
    [200, "2"],
    [150, "1,5"],
    [25, "0,25"],
    [5, "0,05"],
    [1000, "10"],
  ])("US-60 AC-1: writes %i hundredths as %j", (hundredths, text) => {
    expect(formatQuantity(hundredths)).toBe(text);
  });
});
