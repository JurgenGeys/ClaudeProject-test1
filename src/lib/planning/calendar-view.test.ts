import { describe, expect, it } from "vitest";

import type { CalendarParams } from "@/lib/validation/calendar";

import {
  buildCalendar,
  periodDays,
  type CalendarTask,
  type CalendarTechnician,
} from "./calendar-view";

const TODAY = "2026-11-23"; // a Monday

const technician = (id: string, isActive = true): CalendarTechnician => ({
  id,
  fullName: id,
  isActive,
  startTime: "07:30",
});
const task = (number: number, technicianId: string, day = TODAY): CalendarTask => ({
  version: "2026-11-23T09:00:00.000000Z",
  number,
  technicianId,
  day,
  startTime: "10:00",
  estimatedMinutes: 60,
  status: "assigned",
  workType: "repair",
  customerName: "Fam. Van Dyck",
  city: "Herentals",
});

const ANN = technician("ann");
const BEN = technician("ben");
const TOM = technician("tom", false);
const params = (changes: Partial<CalendarParams> = {}): CalendarParams => ({
  view: "day",
  date: null,
  technician: null,
  ...changes,
});
const build = (changes: Partial<CalendarParams>, tasks: CalendarTask[] = []) =>
  buildCalendar(params(changes), TODAY, [ANN, BEN, TOM], tasks);
const columnsOf = (calendar: ReturnType<typeof build>) =>
  calendar.columns.map(
    ({ technician: { id }, day, plan }) =>
      `${id} ${day} ${plan.tasks.map(({ number }) => number).join("+")}`,
  );

describe("periodDays", () => {
  it.each(["2026-11-23", "2026-11-26", "2026-11-29"])(
    "US-15 AC-5: the week of %s runs from Monday to Sunday",
    (date) => {
      const days = periodDays("week", date);
      expect([days[0], days[6], days.length]).toEqual(["2026-11-23", "2026-11-29", 7]);
    },
  );

  it("is the day itself in the day view", () => {
    expect(periodDays("day", "2026-11-28")).toEqual(["2026-11-28"]);
  });

  it("keeps the calendar days around the change to summer time", () => {
    expect(periodDays("week", "2026-03-29")[6]).toBe("2026-03-29");
  });
});

describe("buildCalendar, day", () => {
  it("US-15 AC-1: has a column per active technician with that technician's tasks of today", () => {
    const calendar = build({}, [task(1, "ben"), task(2, "ben", "2026-11-24")]);
    expect(calendar.date).toBe(TODAY);
    expect(columnsOf(calendar)).toEqual([`ann ${TODAY} `, `ben ${TODAY} 1`]);
  });

  it("US-15 AC-5: shows a switched-off technician only with tasks in the period", () => {
    expect(build({}).technicians.map(({ id }) => id)).toEqual(["ann", "ben"]);
    expect(columnsOf(build({}, [task(1, "tom")]))).toEqual([
      `ann ${TODAY} `,
      `ben ${TODAY} `,
      `tom ${TODAY} 1`,
    ]);
  });

  it("US-15 AC-5: filters on a technician, and ignores one who is not there to choose", () => {
    expect(build({ technician: "ben" }).columns).toHaveLength(1);
    expect(build({ technician: "ben" }).technicianId).toBe("ben");
    for (const unknown of ["nobody", "tom"]) {
      const calendar = build({ technician: unknown });
      expect([calendar.technicianId, calendar.columns.length]).toEqual([null, 2]);
    }
  });

  it("has no columns without technicians", () => {
    expect(buildCalendar(params(), TODAY, [], []).columns).toEqual([]);
    expect(buildCalendar(params({ view: "week" }), TODAY, [], []).columns).toEqual([]);
  });
});

describe("buildCalendar, week", () => {
  it("US-15 AC-5: shows Monday to Friday of the first active technician", () => {
    const calendar = build({ view: "week" });
    expect(calendar.technicianId).toBe("ann");
    expect(calendar.columns.map(({ day }) => day)).toEqual(periodDays("week", TODAY).slice(0, 5));
  });

  it("adds Saturday or Sunday only when there is a task", () => {
    const calendar = build({ view: "week", technician: "ben" }, [task(1, "ben", "2026-11-28")]);
    expect(calendar.columns.map(({ day }) => day)).toEqual(periodDays("week", TODAY).slice(0, 6));
  });

  it("falls back to a switched-off technician with tasks when nobody is active", () => {
    const calendar = buildCalendar(params({ view: "week" }), TODAY, [TOM], [task(1, "tom")]);
    expect(calendar.technicianId).toBe("tom");
  });
});
