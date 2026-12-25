import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireRole = vi.fn();
vi.mock("@/lib/auth/session", () => ({
  requireRole: (...args: unknown[]) => requireRole(...args),
}));
const getDb = vi.fn();
vi.mock("@/db/client", () => ({ getDb: () => getDb() }));

import { listTechnicianStartTimes, updateStartTimes } from "./start-times";

/**
 * A stand-in for the queries: `rows` is what the select finds (and locks), `dayStarts` what the
 * query of the other start times finds (the only one that selects a `day`).
 */
function fakeDb(rows: unknown[], dayStarts: unknown[] = []) {
  const set = vi.fn(() => ({ where: async () => undefined }));
  const found = Object.assign(Promise.resolve(rows), { for: async () => rows });
  const db = {
    select: vi.fn((fields: Record<string, unknown>) => ({
      from: () => ({
        where: () => ({ orderBy: () => ("day" in fields ? Promise.resolve(dayStarts) : found) }),
      }),
    })),
    update: () => ({ set }),
  };
  return { db: db as unknown as Parameters<typeof updateStartTimes>[0], set, select: db.select };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("listTechnicianStartTimes", () => {
  it("checks the backoffice role before it connects to the database", async () => {
    requireRole.mockRejectedValue(new Error("forbidden"));
    await expect(listTechnicianStartTimes()).rejects.toThrow("forbidden");
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(getDb).not.toHaveBeenCalled();
  });

  it("sorts by name and shows the time without seconds", async () => {
    getDb.mockReturnValue(
      fakeDb([
        { id: "2", fullName: "Sarah Aerts", invited: false, startTime: null },
        { id: "1", fullName: "bram Claes", invited: true, startTime: "08:00:00" },
      ]).db,
    );
    expect(await listTechnicianStartTimes()).toEqual([
      { id: "1", fullName: "bram Claes", invited: true, startTime: "08:00", deviations: [] },
      { id: "2", fullName: "Sarah Aerts", invited: false, startTime: null, deviations: [] },
    ]);
  });

  it("BT-K07: adds the other start times to their own technician", async () => {
    getDb.mockReturnValue(
      fakeDb(
        [{ id: "1", fullName: "Kevin Wouters", invited: false, startTime: "07:30:00" }],
        [
          { technicianId: "1", day: "2026-11-26", startTime: "09:00:00" },
          { technicianId: "9", day: "2026-11-27", startTime: "10:00:00" },
        ],
      ).db,
    );
    const [kevin] = await listTechnicianStartTimes();
    expect(kevin!.deviations).toEqual([{ day: "2026-11-26", startTime: "09:00" }]);
  });
});

describe("updateStartTimes", () => {
  const locked = [
    { id: "a", startTime: null },
    { id: "b", startTime: "08:00:00" },
  ];
  const changes = [
    { technicianId: "a", previous: null, startTime: "07:30" },
    { technicianId: "b", previous: "08:00", startTime: null },
  ];

  it("writes every change when the old values still hold", async () => {
    const fake = fakeDb(locked);
    expect(await updateStartTimes(fake.db, changes)).toBe(true);
    expect(fake.set.mock.calls).toEqual([
      [{ defaultStartTime: "07:30" }],
      [{ defaultStartTime: null }],
    ]);
  });

  it.each([
    ["one old value changed", [locked[0], { id: "b", startTime: "09:00:00" }]],
    ["one technician is no longer active", [locked[0]]],
  ])("writes nothing when %s", async (_name, rows) => {
    const fake = fakeDb(rows);
    expect(await updateStartTimes(fake.db, changes)).toBe(false);
    expect(fake.set).not.toHaveBeenCalled();
  });

  it("does not query for an empty list", async () => {
    const fake = fakeDb([]);
    expect(await updateStartTimes(fake.db, [])).toBe(true);
    expect(fake.select).not.toHaveBeenCalled();
  });
});
