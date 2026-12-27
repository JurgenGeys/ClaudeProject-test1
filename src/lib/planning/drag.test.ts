import { describe, expect, it } from "vitest";

import { parseMoveTaskForm, type MoveTaskData } from "@/lib/validation/move-task";

import {
  isSamePlace,
  keyboardTarget,
  minutesAt,
  moveTaskFormData,
  topOfMinutes,
  type DraggedTask,
  type Landing,
} from "./drag";

const RANGE = { start: 7 * 60, end: 19 * 60 };
const at = (offset: number) => minutesAt(offset, RANGE.start, RANGE.end);

describe("dragging on the grid", () => {
  it("US-19 AC-2: a block lands on the nearest quarter", () => {
    const fourteen = topOfMinutes(14 * 60, RANGE.start);
    expect(at(fourteen)).toBe(14 * 60);
    // A quarter is 24 pixels: less than half stays, more than half goes to the next one.
    expect(at(fourteen + 11)).toBe(14 * 60);
    expect(at(fourteen + 13)).toBe(14 * 60 + 15);
    expect(at(fourteen - 13)).toBe(13 * 60 + 45);
  });

  it("US-19 AC-2: stays within the hours of the grid", () => {
    expect(at(-500)).toBe(RANGE.start);
    expect(at(5000)).toBe(RANGE.end - 15);
  });

  const columns = [
    { left: 100, top: 200, width: 200, rangeStart: RANGE.start },
    { left: 300, top: 200, width: 200, rangeStart: RANGE.start },
  ];
  const block = { left: 100, top: 400, width: 200 };

  it("moves a quarter with up and down, a column with left and right", () => {
    const press = (key: string, box = block) => keyboardTarget(key, box, columns, 600);
    expect(press("ArrowDown")).toEqual({ x: 100, y: 424 });
    expect(press("ArrowUp")).toEqual({ x: 100, y: 376 });
    expect(press("ArrowRight")).toEqual({ x: 300, y: 400 });
    // There is nothing left of the first column, nor right of the last one.
    expect(press("ArrowLeft")).toEqual({ x: 100, y: 400 });
    expect(press("ArrowRight", { ...block, left: 300 })).toEqual({ x: 300, y: 400 });
    expect(press("KeyA")).toBeNull();
    expect(keyboardTarget("ArrowDown", block, [], 600)).toBeNull();
  });

  it("puts a task from the list in a column at its planned time", () => {
    const outside = { left: 900, top: 50, width: 250 };
    const planned = 9 * 60;
    const y = 200 + topOfMinutes(planned, RANGE.start);
    expect(keyboardTarget("ArrowDown", outside, columns, planned)).toEqual({ x: 100, y });
    expect(keyboardTarget("ArrowLeft", outside, columns, planned)).toEqual({ x: 300, y });
  });

  const task: DraggedTask = {
    number: 1043,
    version: "2026-11-23T09:00:00.000000Z",
    status: "assigned",
    customerName: "Fam. Van Dyck",
    start: 600,
    duration: 45,
    from: { day: "2026-11-23", technicianId: "kevin", technicianName: "Kevin Wouters" },
  };
  const landing: Landing = {
    day: "2026-11-23",
    technicianId: "kevin",
    technicianName: "Kevin Wouters",
    label: "Kevin Wouters",
    rangeStart: RANGE.start,
    rangeEnd: RANGE.end,
    minutes: 600,
  };

  it("sees a drop on the same place", () => {
    expect(isSamePlace(task, landing)).toBe(true);
    expect(isSamePlace(task, { ...landing, minutes: 615 })).toBe(false);
    expect(isSamePlace(task, { ...landing, technicianId: "sarah" })).toBe(false);
    expect(isSamePlace(task, { ...landing, day: "2026-11-24" })).toBe(false);
    expect(isSamePlace({ ...task, from: null }, landing)).toBe(false);
  });

  it("writes the form that the server reads", () => {
    const move: MoveTaskData = {
      number: 1043,
      version: task.version,
      scheduledDate: "2026-11-23",
      startTime: "14:00",
      assigneeId: "33333333-3333-4333-8333-333333333333",
      source: "calendar",
    };
    expect(parseMoveTaskForm(moveTaskFormData(move))).toEqual(move);
    const undo = { ...move, assigneeId: null, source: "undo" as const };
    expect(parseMoveTaskForm(moveTaskFormData(undo))).toEqual(undo);
  });
});
