import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireRole = vi.fn();
vi.mock("@/lib/auth/session", () => ({
  requireRole: (...args: unknown[]) => requireRole(...args),
}));
const getDb = vi.fn();
vi.mock("@/db/client", () => ({ getDb: () => getDb() }));

import { getCalendar } from "./calendar";

/**
 * A stand-in for the five queries: technicians are filtered, the planned and the open tasks are
 * joined with their customer (only the open ones are ordered), the rest is counted and the other
 * start times of a day are sorted.
 */
function fakeDb(
  technicians: unknown[],
  tasks: unknown[],
  open: unknown[] = [],
  other = 0,
  dayStarts: unknown[] = [],
) {
  return {
    select: (columns: object) => ({
      from: () => ({
        where: () =>
          "total" in columns
            ? Promise.resolve([{ total: other }])
            : Object.assign(Promise.resolve(technicians), { orderBy: async () => dayStarts }),
        innerJoin: () => ({
          where: () => Object.assign(Promise.resolve(tasks), { orderBy: async () => open }),
        }),
      }),
    }),
  };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("getCalendar", () => {
  it("checks the backoffice role before it connects to the database", async () => {
    requireRole.mockRejectedValue(new Error("forbidden"));
    await expect(getCalendar({})).rejects.toThrow("forbidden");
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(getDb).not.toHaveBeenCalled();
  });

  it("BT-K04: gives each technician the start time without seconds, sorted by name", async () => {
    getDb.mockReturnValue(
      fakeDb(
        [
          { id: "2", fullName: "Sarah Aerts", isActive: true, startTime: null },
          { id: "1", fullName: "bram Claes", isActive: true, startTime: "07:30:00" },
        ],
        [
          {
            number: 1001,
            day: "2026-11-23",
            startTime: "10:00:00",
            estimatedMinutes: 45,
            technicianId: "1",
            status: "assigned",
            workType: "repair",
            customerName: "Bakkerij",
            city: "Geel",
          },
        ],
      ),
    );
    const calendar = await getCalendar({ date: "2026-11-23" });
    expect(calendar.columns.map(({ technician }) => technician.startTime)).toEqual(["07:30", null]);
    expect(calendar.columns[0]!.plan.tasks[0]).toMatchObject({ start: 600, end: 645 });
  });

  it("US-17 AC-1: gives the open tasks, without seconds, and the number of other ones", async () => {
    const open = {
      number: 1064,
      day: "2026-11-23",
      startTime: "13:00:00",
      estimatedMinutes: 45,
      workType: "repair",
      customerName: "Fam. Peeters",
      city: "Mol",
    };
    getDb.mockReturnValue(fakeDb([], [], [open], 3));
    const { unplanned } = await getCalendar({ date: "2026-11-23" });
    expect(unplanned).toMatchObject({ total: 1, later: 3 });
    expect(unplanned.groups.flatMap((group) => group.tasks)).toEqual([
      { ...open, startTime: "13:00" },
    ]);
  });

  it("BT-K07: a day with another start time differs from the default, only that day", async () => {
    getDb.mockReturnValue(
      fakeDb(
        [{ id: "1", fullName: "Kevin Wouters", isActive: true, startTime: "07:30:00" }],
        [],
        [],
        0,
        [{ technicianId: "1", day: "2026-11-26", startTime: "09:00:00" }],
      ),
    );
    const calendar = await getCalendar({ view: "week", date: "2026-11-23" });
    expect(calendar.columns.map(({ day, dayStart }) => [day, dayStart.time])).toEqual([
      ["2026-11-23", "07:30"],
      ["2026-11-24", "07:30"],
      ["2026-11-25", "07:30"],
      ["2026-11-26", "09:00"],
      ["2026-11-27", "07:30"],
    ]);
    expect(calendar.columns[3]!.dayStart.deviation).toBe(true);
    expect(calendar.columns[3]!.technician.startTime).toBe("07:30");
  });
});
