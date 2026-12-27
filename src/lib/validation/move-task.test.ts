import { describe, expect, it } from "vitest";

import { parseMoveTaskForm } from "./move-task";

const VALID = {
  taskNumber: "1043",
  version: "2026-11-23T09:00:00.000000Z",
  scheduledDate: "2026-11-23",
  startTime: "14:15",
  assigneeId: "33333333-3333-4333-8333-333333333333",
  source: "calendar",
};

function parse(changes: Partial<Record<keyof typeof VALID, string>> = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ ...VALID, ...changes })) {
    data.set(key, value);
  }
  return parseMoveTaskForm(data);
}

describe("parseMoveTaskForm", () => {
  it("reads a move", () => {
    expect(parse()).toMatchObject({ number: 1043, startTime: "14:15", source: "calendar" });
  });

  it("US-19 AC-2: refuses a time that is no quarter", () => {
    expect(parse({ startTime: "14:10" })).toBeNull();
  });

  it("refuses anything that the calendar does not send", () => {
    expect(parse({ taskNumber: "0" })).toBeNull();
    expect(parse({ version: "gisteren" })).toBeNull();
    expect(parse({ scheduledDate: "2026-02-30" })).toBeNull();
    expect(parse({ assigneeId: "kevin" })).toBeNull();
    expect(parse({ source: "proposal" })).toBeNull();
    expect(parseMoveTaskForm(new FormData())).toBeNull();
  });

  it("only lets 'Ongedaan maken' leave a task without technician", () => {
    expect(parse({ assigneeId: "" })).toBeNull();
    expect(parse({ assigneeId: "", source: "undo" })).toMatchObject({ assigneeId: null });
  });
});
