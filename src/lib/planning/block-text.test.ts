import { describe, expect, it } from "vitest";

import { blockName, isLocked, periodTitle, shortDay } from "./block-text";
import type { CalendarTask } from "./calendar-view";
import { planDay } from "./day-plan";

const TASK: CalendarTask = {
  number: 1043,
  technicianId: "a",
  day: "2026-11-23",
  startTime: "13:30",
  estimatedMinutes: 60,
  status: "assigned",
  workType: "inspection",
  customerName: "Fam. Van Dyck",
  city: "Herentals",
};

describe("blockName", () => {
  it("US-15 AC-1: names number, customer, city, kind of work, hours and status", () => {
    expect(blockName(planDay([TASK]).tasks[0]!)).toBe(
      "Taak #1043, Fam. Van Dyck, Herentals, Nazicht, 13:30 tot 14:30, Toegewezen",
    );
  });

  it("adds that a task is locked and that it overlaps", () => {
    const [first] = planDay([
      { ...TASK, status: "picked_up" as const },
      { ...TASK, number: 1044, startTime: "14:00" },
    ]).tasks;
    expect(blockName(first!)).toMatch(/Opgepikt, ligt vast, overlapt: 30 minuten te weinig tijd$/);
  });

  it.each([
    ["assigned", false],
    ["picked_up", true],
    ["completed", true],
    ["invoiced", true],
  ] as const)("locks %s: %s", (status, locked) => {
    expect(isLocked(status)).toBe(locked);
  });
});

describe("dates above the calendar", () => {
  it("writes a day without and with the year, and a week", () => {
    expect(shortDay("2026-11-23")).toBe("ma 23/11");
    expect(periodTitle("day", ["2026-11-23"])).toBe("ma 23/11/2026");
    expect(periodTitle("week", ["2026-11-23", "2026-11-27"])).toBe("week 23/11 tot 27/11");
  });
});
