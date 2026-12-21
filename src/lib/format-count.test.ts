import { describe, expect, it } from "vitest";

import { formatCount } from "./format-count";

describe("formatCount", () => {
  it.each([
    [0, "0"],
    [999, "999"],
    [1000, "1\u00a0000"],
    [2000, "2\u00a0000"],
    [20_000, "20\u00a0000"],
    [1_234_567, "1\u00a0234\u00a0567"],
  ])("writes %i as %j", (count, text) => {
    expect(formatCount(count)).toBe(text);
  });

  it("refuses what is not a count", () => {
    expect(() => formatCount(-1)).toThrow(RangeError);
    expect(() => formatCount(1.5)).toThrow(RangeError);
    expect(() => formatCount(Number.NaN)).toThrow(RangeError);
  });
});
