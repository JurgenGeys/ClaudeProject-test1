import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  insertMaterial,
  insertPriceVersion,
  setMaterialActive,
  updateMaterialFields,
} from "./price-list-save";

// The decisions of the writers, without a database; `src/db/price-list-save.db.test.ts` proves the
// statements against PostgreSQL.

/** A transaction that answers the locked item and records what is written. */
function fakeTx(item?: Record<string, unknown>, updated: unknown[] = []) {
  const written: unknown[] = [];
  const chain = (rows: unknown) => {
    const link: Record<string, unknown> = {
      then: (resolve: (value: unknown) => void) => resolve(rows),
    };
    for (const method of ["from", "where", "for", "returning"]) {
      link[method] = () => link;
    }
    link.values = link.set = (values: unknown) => {
      written.push(values);
      return link;
    };
    return link;
  };
  const tx = {
    select: () => chain(item ? [item] : []),
    insert: () => chain([{ id: "new" }]),
    update: () => chain(updated),
  } as unknown as Parameters<typeof insertMaterial>[0];
  return { tx, written };
}

const MATERIAL = {
  kind: "material",
  description: "Filter",
  articleCode: null,
  isActive: true,
  versionMatches: true,
};
const RATE = { ...MATERIAL, kind: "labour" };
const PRICE = { price: 0, validFrom: "2027-01-01", articleCode: "ARB-01" };
const FORM = { version: "v", zeroConfirmed: false };

describe("insertPriceVersion", () => {
  it.each([
    ["not-found", undefined],
    ["changed", { ...RATE, versionMatches: false }],
    ["changed", { ...MATERIAL, isActive: false }],
    ["confirm-zero", RATE],
  ])("answers %s and writes nothing", async (kind, item) => {
    const { tx, written } = fakeTx(item);
    expect(await insertPriceVersion(tx, "u", "i", PRICE, FORM)).toEqual({ kind });
    expect(written).toEqual([]);
  });

  it("US-62 AC-9: saves a confirmed rate of € 0,00 with its new article code", async () => {
    const { tx, written } = fakeTx(RATE);
    const form = { ...FORM, zeroConfirmed: true };
    expect(await insertPriceVersion(tx, "u", "i", PRICE, form)).toEqual({
      kind: "saved",
      isRate: true,
      articleCodeChanged: true,
    });
    expect(written).toEqual([
      { articleCode: "ARB-01" },
      { priceItemId: "i", validFrom: "2027-01-01", unitPriceCents: 0, createdBy: "u" },
    ]);
  });

  it("asks nothing for a material of € 0,00 and leaves its article code", async () => {
    const { tx, written } = fakeTx(MATERIAL);
    expect(await insertPriceVersion(tx, "u", "i", PRICE, FORM)).toMatchObject({
      kind: "saved",
      isRate: false,
      articleCodeChanged: false,
    });
    expect(written).toHaveLength(1);
  });
});

describe("the writers of a material", () => {
  it("saves a new material with its first price for the user", async () => {
    const { tx, written } = fakeTx();
    const data = { ...PRICE, description: "Filter", unit: "piece" as const, price: 1250 };
    expect(await insertMaterial(tx, "u", data)).toBe("new");
    expect(written).toMatchObject([
      { kind: "material", createdBy: "u" },
      { priceItemId: "new", unitPriceCents: 1250, createdBy: "u" },
    ]);
  });

  it.each([
    ["not-found", undefined],
    ["not-found", RATE],
    ["changed", { ...MATERIAL, versionMatches: false }],
    ["changed", { ...MATERIAL, isActive: false }],
  ])("does not change a material: %s", async (kind, item) => {
    const { tx, written } = fakeTx(item);
    const data = { description: "Nieuw", articleCode: null };
    expect(await updateMaterialFields(tx, "i", "v", data)).toEqual({ kind });
    expect(written).toEqual([]);
  });

  it("names the changed fields", async () => {
    const { tx } = fakeTx(MATERIAL);
    const data = { description: "Nieuw", articleCode: "F-1" };
    expect(await updateMaterialFields(tx, "i", "v", data)).toEqual({
      kind: "updated",
      changedFields: ["description", "article_code"],
    });
  });

  it.each([
    [[{ id: "i" }], true],
    [[], false],
  ])("says whether something was switched (%#)", async (rows, expected) => {
    const { tx } = fakeTx(undefined, rows);
    expect(await setMaterialActive(tx, "i", false)).toBe(expected);
  });
});
