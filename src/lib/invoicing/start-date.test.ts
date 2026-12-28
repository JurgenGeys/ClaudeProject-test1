import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { earliestPriceDate, getInvoicingStartDate } from "./start-date";

afterEach(() => vi.unstubAllEnvs());

describe("getInvoicingStartDate", () => {
  it.each([
    ["2027-01-04", "2027-01-04"],
    [" 2027-01-04 ", "2027-01-04"],
    ["2028-02-29", "2028-02-29"],
  ])("reads %j", (value, expected) => {
    vi.stubEnv("INVOICING_START_DATE", value);
    expect(getInvoicingStartDate()).toBe(expected);
  });

  it.each([
    undefined,
    "",
    "04/01/2027",
    "2027-1-4",
    "2027-02-29",
    "2027-13-01",
    "2027-01-04T00:00",
  ])("is off for %j", (value) => {
    vi.stubEnv("INVOICING_START_DATE", value);
    expect(getInvoicingStartDate()).toBeUndefined();
  });
});

describe("earliestPriceDate", () => {
  const now = new Date("2026-12-28T23:30:00Z");

  it("is the start date when that is set", () => {
    vi.stubEnv("INVOICING_START_DATE", "2026-11-02");
    expect(earliestPriceDate(now)).toBe("2026-11-02");
  });

  it.each([undefined, "", "2026-02-30"])("is today in Belgium for %j", (value) => {
    vi.stubEnv("INVOICING_START_DATE", value);
    expect(earliestPriceDate(now)).toBe("2026-12-29");
  });
});
