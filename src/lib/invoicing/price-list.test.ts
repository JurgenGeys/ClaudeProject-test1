import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { queryPriceList, toPriceListItem, type PriceHistoryEntry } from "./price-list";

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

/** Answers the two queries of the price list: the items, then the versions with their author. */
function fakeDb(...results: unknown[][]) {
  const select = () => {
    const rows = results.shift();
    const chain = {
      from: () => chain,
      innerJoin: () => chain,
      orderBy: () => chain,
      then: (resolve: (value: unknown) => void) => resolve(rows),
    };
    return chain;
  };
  return { select } as unknown as Parameters<typeof queryPriceList>[0];
}

describe("queryPriceList", () => {
  it("splits the hourly rate from the materials and gives each item its own prices", async () => {
    const version = price("p1", "2027-01-01", 1250, "2026-12-01T10:00:00Z");
    const list = await queryPriceList(
      fakeDb(
        [
          { ...ITEM, id: "rate", kind: "labour", unit: "hour" },
          { ...ITEM, id: "m1", kind: "material" },
        ],
        [{ ...version, priceItemId: "m1" }],
      ),
      "2027-02-01",
    );
    expect(list.rate).toMatchObject({ id: "rate", history: [] });
    expect(list.materials).toMatchObject([{ id: "m1", history: [version] }]);
    expect(list.materials[0]).not.toHaveProperty("kind");
  });

  it("has no rate without the labour row", async () => {
    expect(await queryPriceList(fakeDb([], []), "2027-02-01")).toEqual({
      rate: null,
      materials: [],
    });
  });
});
