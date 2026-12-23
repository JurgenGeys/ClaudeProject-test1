import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireRole = vi.fn();
vi.mock("@/lib/auth/session", () => ({
  requireRole: (...args: unknown[]) => requireRole(...args),
}));
const getDb = vi.fn();
vi.mock("@/db/client", () => ({ getDb: () => getDb() }));

import { getCalendar } from "./calendar";

/** A stand-in for the two queries: technicians are ordered, tasks are joined with their customer. */
function fakeDb(technicians: unknown[], tasks: unknown[]) {
  return {
    select: () => ({
      from: () => ({
        where: () => ({ orderBy: async () => technicians }),
        innerJoin: () => ({ where: async () => tasks }),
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

  it("US-27 AC-1: gives each technician the start time without seconds, sorted by name", async () => {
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
});
