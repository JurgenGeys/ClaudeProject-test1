import { describe, expect, it } from "vitest";

import { isLocked, periodTitle, shortDay } from "./block-text";

describe("isLocked", () => {
  it.each([
    ["assigned", false],
    ["picked_up", true],
    ["completed", true],
    ["invoiced", true],
  ] as const)("locks %s: %s", (status, locked) => {
    expect(isLocked(status)).toBe(locked);
  });
});

describe("dates above the calendar", () => {
  it("writes a day without and with the year, and a week", () => {
    expect(shortDay("2026-11-23")).toBe("ma 23/11");
    expect(periodTitle("day", ["2026-11-23"])).toBe("ma 23/11/2026");
    expect(periodTitle("week", ["2026-11-23", "2026-11-27"])).toBe("week 23/11 tot 27/11");
  });
});
