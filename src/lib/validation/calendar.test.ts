import { describe, expect, it } from "vitest";

import { calendarHref, parseCalendarParams } from "./calendar";

const ID = "11111111-1111-4111-8111-111111111111";

describe("parseCalendarParams", () => {
  it("US-15 AC-5: reads view, date and technician", () => {
    expect(parseCalendarParams({ view: "week", date: "2026-11-23", technician: ID })).toEqual({
      view: "week",
      date: "2026-11-23",
      technician: ID,
    });
  });

  it.each([
    {},
    { view: "month", date: "2026-02-30", technician: "kevin" },
    { view: ["week", "day"], date: ["2026-11-23", "2026-11-24"], technician: [ID, ID] },
    { view: "", date: "1999-12-31", technician: "" },
  ])("ignores missing or invalid values: %o", (raw) => {
    expect(parseCalendarParams(raw)).toEqual({ view: "day", date: null, technician: null });
  });
});

describe("calendarHref", () => {
  it("leaves the default values out", () => {
    expect(calendarHref({ view: "day" })).toBe("/tasks/calendar");
    expect(calendarHref({ view: "week", date: "2026-11-23", technician: ID })).toBe(
      `/tasks/calendar?view=week&date=2026-11-23&technician=${ID}`,
    );
  });
});
