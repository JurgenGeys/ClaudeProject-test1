import { describe, expect, it } from "vitest";

import { formatClock, gridRange, minutesOfDay, planDay, type DayTask } from "./day-plan";

const task = (number: number, startTime: string, estimatedMinutes: number): DayTask => ({
  number,
  startTime,
  estimatedMinutes,
});

const overview = (tasks: DayTask[]) =>
  planDay(tasks).tasks.map(({ number, shortage, lane, lanes }) => ({
    number,
    shortage,
    lane,
    lanes,
  }));

describe("clock times", () => {
  it("converts to minutes since midnight and back, past midnight too", () => {
    expect(minutesOfDay("07:30")).toBe(450);
    expect(formatClock(450)).toBe("07:30");
    expect(formatClock(25 * 60)).toBe("01:00");
  });
});

describe("planDay", () => {
  it("US-15 AC-1: a task of 1u30 at 10:00 is a block from 10:00 to 11:30", () => {
    const [block] = planDay([task(1, "10:00", 90)]).tasks;
    expect([formatClock(block!.start), formatClock(block!.end)]).toEqual(["10:00", "11:30"]);
  });

  it("orders by start time, then by task number", () => {
    const plan = planDay([task(3, "13:00", 60), task(2, "08:00", 60), task(1, "13:00", 60)]);
    expect(plan.tasks.map(({ number }) => number)).toEqual([2, 1, 3]);
  });

  it("knows the first arrival and the latest end, also of a task that started earlier", () => {
    const plan = planDay([task(1, "08:00", 480), task(2, "09:00", 60)]);
    expect([plan.firstStart, plan.end]).toEqual([480, 960]);
  });

  it("has no first arrival and no end without tasks", () => {
    expect(planDay([])).toEqual({ tasks: [], firstStart: null, end: null, warnings: 0 });
  });

  it("does not warn when a task starts as the previous one ends", () => {
    const plan = planDay([task(1, "08:00", 60), task(2, "09:00", 60)]);
    expect(plan.warnings).toBe(0);
    expect(overview([task(1, "08:00", 60), task(2, "09:00", 60)])).toEqual([
      { number: 1, shortage: null, lane: 0, lanes: 1 },
      { number: 2, shortage: null, lane: 0, lanes: 1 },
    ]);
  });

  it("warns both tasks of an overlap with the missing minutes, side by side", () => {
    const tasks = [task(1, "08:00", 90), task(2, "09:00", 60)];
    expect(planDay(tasks).warnings).toBe(2);
    expect(overview(tasks)).toEqual([
      { number: 1, shortage: 30, lane: 0, lanes: 2 },
      { number: 2, shortage: 30, lane: 1, lanes: 2 },
    ]);
  });

  it("sees an overlap with a long task past a short one in between", () => {
    const tasks = [task(1, "08:00", 240), task(2, "09:00", 15), task(3, "10:00", 60)];
    expect(overview(tasks)).toEqual([
      { number: 1, shortage: 180, lane: 0, lanes: 2 },
      { number: 2, shortage: 180, lane: 1, lanes: 2 },
      { number: 3, shortage: 120, lane: 1, lanes: 2 },
    ]);
  });
});

describe("gridRange", () => {
  it("runs from 07:00 to 19:00", () => {
    expect(gridRange([planDay([task(1, "10:00", 60)])], [450])).toEqual({ start: 420, end: 1140 });
  });

  it("stretches to whole hours around blocks and start times outside that window", () => {
    expect(gridRange([planDay([task(1, "20:00", 75)])], [])).toEqual({ start: 420, end: 1320 });
    expect(gridRange([], [330])).toEqual({ start: 300, end: 1140 });
  });
});
