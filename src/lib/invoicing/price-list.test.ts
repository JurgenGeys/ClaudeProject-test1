import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { toPriceListItem, type PriceHistoryEntry } from "./price-list";

const ITEM = {
  id: "i1",
  description: "Filter",
  unit: "piece" as const,
  articleCode: null,
  isActive: true,
  version: "v",
};

function price(id: string, validFrom: string, cents: number, savedAt: string): PriceHistoryEntry {
  return {
    id,
    validFrom,
    unitPriceCents: cents,
    createdAt: new Date(savedAt),
    createdByName: "Sofie Peeters",
  };
}

describe("toPriceListItem", () => {
  const versions = [
    price("old", "2027-01-01", 100, "2026-12-01T10:00:00Z"),
    price("later", "2027-05-01", 500, "2026-12-01T10:00:00Z"),
    price("now", "2027-02-01", 200, "2026-12-01T10:00:00Z"),
    price("next-first", "2027-03-01", 300, "2026-12-01T10:00:00Z"),
    price("next-corrected", "2027-03-01", 350, "2026-12-02T10:00:00Z"),
  ];

  it("shows the price of today and the first one that comes after it", () => {
    const item = toPriceListItem(ITEM, versions, "2027-02-15");
    expect(item.current?.id).toBe("now");
    expect(item.planned?.id).toBe("next-corrected");
  });

  it("US-74 AC-2: keeps every version, old and new, the newest date first", () => {
    const item = toPriceListItem(ITEM, versions, "2027-02-15");
    expect(item.history.map((version) => version.id)).toEqual([
      "later",
      "next-corrected",
      "next-first",
      "now",
      "old",
    ]);
  });

  it("has no price today when every price starts later", () => {
    const item = toPriceListItem(ITEM, versions, "2026-12-31");
    expect(item.current).toBeNull();
    expect(item.planned?.id).toBe("old");
  });

  it("has nothing for an item without a price", () => {
    expect(toPriceListItem(ITEM, [], "2027-02-15")).toMatchObject({
      current: null,
      planned: null,
      history: [],
    });
  });
});
