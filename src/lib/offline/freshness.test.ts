import { describe, expect, it } from "vitest";

import { freshnessOf } from "./freshness";

// Winter time in Belgium: UTC+1.
const NOW = new Date("2026-12-23T08:00:00.000Z");

describe("how old the saved copy is", () => {
  it.each([
    ["2026-12-23T06:45:00.000Z", { isOutdated: false, day: "vandaag", time: "07:45" }],
    ["2026-12-22T20:10:00.000Z", { isOutdated: true, day: "gisteren", time: "21:10" }],
    ["2026-12-21T20:10:00.000Z", { isOutdated: true, day: "ma 21/12", time: "21:10" }],
  ])("describes %s", (syncedAt, expected) => {
    expect(freshnessOf(syncedAt, NOW)).toEqual(expected);
  });

  it("US-42 AC-2: is outdated from 00:00 Belgian time, not 00:00 UTC", () => {
    expect(freshnessOf("2026-12-22T22:59:00.000Z", NOW).isOutdated).toBe(true);
    expect(freshnessOf("2026-12-22T23:00:00.000Z", NOW).isOutdated).toBe(false);
  });
});
