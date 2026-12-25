import { describe, expect, it } from "vitest";

import { groupUnplanned, type UnplannedTask } from "./unplanned";

const TODAY = "2026-11-23";
const task = (number: number, day: string): UnplannedTask => ({
  version: "2026-11-23T09:00:00.000000Z",
  number,
  day,
  startTime: "10:00",
  estimatedMinutes: 45,
  workType: "repair",
  customerName: "Fam. Van Dyck",
  city: "Herentals",
});

const numbers = (tasks: UnplannedTask[], later = 0) =>
  groupUnplanned(TODAY, tasks, later).groups.map((group) => [
    group.day,
    group.tasks.map(({ number }) => number),
  ]);

describe("the groups of Niet ingepland", () => {
  it("US-17 AC-1: puts all days before today in one group, then a group per day", () => {
    const tasks = [
      task(1, "2026-11-18"),
      task(2, "2026-11-20"),
      task(3, TODAY),
      task(4, TODAY),
      task(5, "2026-11-25"),
    ];
    expect(numbers(tasks)).toEqual([
      [null, [1, 2]],
      [TODAY, [3, 4]],
      ["2026-11-25", [5]],
    ]);
    expect(groupUnplanned(TODAY, tasks, 3)).toMatchObject({ total: 5, later: 3 });
  });

  it("US-17 AC-1: has no groups without tasks", () => {
    expect(groupUnplanned(TODAY, [], 2)).toEqual({ groups: [], total: 0, later: 2 });
  });
});
