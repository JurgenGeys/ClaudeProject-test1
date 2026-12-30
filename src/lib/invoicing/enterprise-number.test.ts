import { describe, expect, it } from "vitest";

import { formatEnterpriseNumber, normalizeEnterpriseNumber } from "./enterprise-number";

describe("US-65 AC-4: the enterprise number", () => {
  it.each([
    ["BE 0000.000.097", "0000000097"],
    ["be0000000097", "0000000097"],
    ["0000000097", "0000000097"],
    [" BE 0000.000.196 ", "0000000196"],
    // Numbers that start with 1 exist too.
    ["1000.000.021", "1000000021"],
  ])("US-65 AC-4: reads '%s' as %s", (typed, digits) => {
    expect(normalizeEnterpriseNumber(typed)).toBe(digits);
  });

  it.each([
    ["a wrong check number", "0000000098"],
    ["9 digits", "000000097"],
    ["11 digits", "00000000970"],
    ["a first digit other than 0 or 1", "2000000055"],
    ["letters", "BE 0000.000.O97"],
    ["another country", "NL0000000097"],
    ["nothing", ""],
  ])("US-65 AC-4: refuses %s", (_name, typed) => {
    expect(normalizeEnterpriseNumber(typed)).toBeNull();
  });

  it("US-65 AC-1: shows the 10 digits as BE 0000.000.097", () => {
    expect(formatEnterpriseNumber("0000000097")).toBe("BE 0000.000.097");
  });
});
