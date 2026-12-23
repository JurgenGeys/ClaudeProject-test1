import { describe, expect, it } from "vitest";

import { START_TIME_MESSAGES } from "./messages";
import { startTimeSchema } from "./start-time";

describe("startTimeSchema", () => {
  it.each(["05:00", "07:30", "07:45", "12:00"])("accepts %s", (value) => {
    expect(startTimeSchema.parse(value)).toBe(value);
  });

  it.each([
    [undefined, START_TIME_MESSAGES.required],
    ["", START_TIME_MESSAGES.required],
    ["7:30", START_TIME_MESSAGES.required],
    ["24:00", START_TIME_MESSAGES.required],
    ["07:10", START_TIME_MESSAGES.notQuarter],
    ["13:10", START_TIME_MESSAGES.notQuarter],
    ["04:45", START_TIME_MESSAGES.outOfRange],
    ["12:15", START_TIME_MESSAGES.outOfRange],
  ])("refuses %j with one message", (value, message) => {
    const issues = startTimeSchema.safeParse(value).error?.issues;
    expect(issues?.map((issue) => issue.message)).toEqual([message]);
  });
});
