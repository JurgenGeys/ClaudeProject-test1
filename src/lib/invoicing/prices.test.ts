import { describe, expect, it } from "vitest";

import { priceOnDay, type PriceVersion } from "./prices";

const version = (
  validFrom: string,
  unitPriceCents: number,
  createdAt = "2026-12-01T10:00:00Z",
): PriceVersion => ({ validFrom, unitPriceCents, createdAt: new Date(createdAt) });

const RATES = [version("2027-01-01", 6000), version("2027-03-01", 6500)];

describe("priceOnDay", () => {
  // The worked example R6 of the design: completed on 28/02, calculated on 02/03.
  it("R6: takes the price of the day of the work, not of the day of calculating", () => {
    expect(priceOnDay(RATES, "2027-02-28")).toBe(6000);
  });

  it("counts a price from its own date on", () => {
    expect(priceOnDay(RATES, "2027-03-01")).toBe(6500);
    expect(priceOnDay(RATES, "2027-01-01")).toBe(6000);
  });

  it("has no price before the first date, or without versions", () => {
    expect(priceOnDay(RATES, "2026-12-31")).toBeNull();
    expect(priceOnDay([], "2027-01-01")).toBeNull();
  });

  it("takes the version saved last of two with the same date, in any order", () => {
    const first = version("2027-01-01", 6000, "2026-12-01T10:00:00Z");
    const second = version("2027-01-01", 6200, "2026-12-02T10:00:00Z");
    expect(priceOnDay([first, second], "2027-01-05")).toBe(6200);
    expect(priceOnDay([second, first], "2027-01-05")).toBe(6200);
  });

  it("lets the later date win over a version that was saved later", () => {
    const later = version("2027-03-01", 6500, "2026-12-01T10:00:00Z");
    const correction = version("2027-01-01", 6100, "2026-12-09T10:00:00Z");
    expect(priceOnDay([later, correction], "2027-03-02")).toBe(6500);
  });

  it("keeps € 0,00 apart from no price", () => {
    expect(priceOnDay([version("2027-01-01", 0)], "2027-01-02")).toBe(0);
  });
});
