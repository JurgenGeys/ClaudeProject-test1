import { describe, expect, it } from "vitest";

import { DEFAULT_VOLUME, parseVolumeArgs, sqlTextArray } from "./volume-data.mts";

describe("parseVolumeArgs", () => {
  it("uses the full volume without arguments", () => {
    expect(parseVolumeArgs([])).toEqual(DEFAULT_VOLUME);
    expect(DEFAULT_VOLUME).toMatchObject({ tasks: 250_000, customers: 3000, technicians: 20 });
  });

  it("lets a smaller run override single values", () => {
    expect(parseVolumeArgs(["--tasks=1000", "--customers=50"])).toEqual({
      ...DEFAULT_VOLUME,
      tasks: 1000,
      customers: 50,
    });
  });

  it.each([["--nothing=5"], ["tasks=5"], ["--tasks=abc"], ["--tasks=-4"], ["--tasks="]])(
    "refuses the unknown or malformed argument %s",
    (argument) => {
      expect(() => parseVolumeArgs([argument])).toThrow(/Unknown argument/);
    },
  );

  it("refuses a value outside the limits", () => {
    expect(() => parseVolumeArgs(["--tasks=5"])).toThrow(/--tasks must be a whole number/);
    expect(() => parseVolumeArgs(["--tasks=99999999"])).toThrow(/--tasks must be a whole number/);
  });
});

describe("sqlTextArray", () => {
  it("quotes every value and doubles single quotes", () => {
    expect(sqlTextArray(["a", "d'Hondt"])).toBe("array['a','d''Hondt']::text[]");
  });
});
