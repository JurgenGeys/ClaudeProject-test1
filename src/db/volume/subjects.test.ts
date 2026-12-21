import type postgres from "postgres";
import { describe, expect, it } from "vitest";

import { median, readVolumeSubjects } from "./subjects";

describe("median", () => {
  it("is the middle value, the upper one for an even count, and 0 for nothing", () => {
    expect(median([30, 10, 20])).toBe(20);
    expect(median([10, 20, 30, 40])).toBe(30);
    expect(median([])).toBe(0);
  });

  it("does not change the list it is given", () => {
    const values = [3, 1, 2];
    median(values);
    expect(values).toEqual([3, 1, 2]);
  });
});

/** A tagged-template stand-in for postgres.js that answers the queries in the order they come. */
function fakeDb(answers: unknown[][]): postgres.Sql {
  let call = 0;
  return (async () => answers[call++]) as unknown as postgres.Sql;
}

describe("readVolumeSubjects", () => {
  const answers = [
    [{ id: "tech" }],
    [{ id: "big", total: 2880 }],
    [{ id: "mid" }],
    [{ id: "task-id", number: 4321 }],
    [{ year: 2026 }],
  ];

  it("names the subjects and puts the periods in the year before this one", async () => {
    expect(await readVolumeSubjects(fakeDb(answers))).toEqual({
      technicianId: "tech",
      customerId: "mid",
      bigCustomerId: "big",
      bigCustomerTasks: 2880,
      taskId: "task-id",
      taskNumber: 4321,
      year: { from: "2025-01-01", to: "2025-12-31" },
      month: { from: "2025-03-01", to: "2025-03-31" },
      week: { from: "2025-03-10", to: "2025-03-16" },
    });
  });

  it("says to run the seed when the data is not there", async () => {
    await expect(readVolumeSubjects(fakeDb([[], [], [], [], [{ year: 2026 }]]))).rejects.toThrow(
      /pnpm volume:seed/,
    );
  });
});
