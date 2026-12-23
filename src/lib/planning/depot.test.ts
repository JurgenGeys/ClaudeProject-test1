import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireRole = vi.fn();
vi.mock("@/lib/auth/session", () => ({
  requireRole: (...args: unknown[]) => requireRole(...args),
}));
const getDb = vi.fn();
vi.mock("@/db/client", () => ({ getDb: () => getDb() }));

import { getDepot, saveDepotFields } from "./depot";

const ADDRESS = { street: "Industriepark 7", postalCode: "2300", city: "Turnhout" };
const VERSION = "2026-12-23T10:00:00.123456Z";

/** A stand-in for the queries: `rows` is what a select finds, `inserted` what an insert returns. */
function fakeDb({ rows = [] as unknown[], inserted = [{ id: 1 }] as unknown[] } = {}) {
  const set = vi.fn(() => ({ where: async () => undefined }));
  const values = vi.fn(() => ({
    onConflictDoNothing: () => ({ returning: async () => inserted }),
  }));
  const found = Object.assign(Promise.resolve(rows), { for: async () => rows });
  const db = {
    select: () => ({ from: () => ({ where: () => found }) }),
    insert: () => ({ values }),
    update: () => ({ set }),
  };
  return { db: db as unknown as Parameters<typeof saveDepotFields>[0], set, values };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("getDepot", () => {
  it("checks the backoffice role before it connects to the database", async () => {
    requireRole.mockRejectedValue(new Error("forbidden"));
    await expect(getDepot()).rejects.toThrow("forbidden");
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(getDb).not.toHaveBeenCalled();
  });

  it("gives the depot with its version, or null when none is set", async () => {
    getDb.mockReturnValue(fakeDb({ rows: [{ ...ADDRESS, version: VERSION }] }).db);
    expect(await getDepot()).toEqual({ ...ADDRESS, version: VERSION });
    getDb.mockReturnValue(fakeDb().db);
    expect(await getDepot()).toBeNull();
  });
});

describe("saveDepotFields", () => {
  it("inserts the first depot, unless a colleague was faster", async () => {
    const first = fakeDb();
    expect(await saveDepotFields(first.db, "s1", null, ADDRESS)).toEqual({
      kind: "saved",
      changedFields: ["street", "postal_code", "city"],
    });
    expect(first.values).toHaveBeenCalledWith({ id: 1, ...ADDRESS, updatedBy: "s1" });
    expect(await saveDepotFields(fakeDb({ inserted: [] }).db, "s1", null, ADDRESS)).toEqual({
      kind: "changed",
    });
  });

  it("updates a depot with the same version and names the changed fields", async () => {
    const fake = fakeDb({ rows: [{ ...ADDRESS, city: "Geel", versionMatches: true }] });
    expect(await saveDepotFields(fake.db, "s1", VERSION, ADDRESS)).toEqual({
      kind: "saved",
      changedFields: ["city"],
    });
    expect(fake.set).toHaveBeenCalledWith({ ...ADDRESS, updatedBy: "s1" });
  });

  it.each([
    ["another version", [{ ...ADDRESS, versionMatches: false }]],
    ["no depot any more", []],
  ])("writes nothing for %s", async (_name, rows) => {
    const fake = fakeDb({ rows });
    expect(await saveDepotFields(fake.db, "s1", VERSION, ADDRESS)).toEqual({ kind: "changed" });
    expect(fake.set).not.toHaveBeenCalled();
  });
});
