import { describe, expect, it } from "vitest";

import { parseStartTimesForm } from "./start-times-form";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

/** A form with one row per entry: `[technician, value in the field, value the page showed]`. */
function form(...rows: [string, string, string][]): FormData {
  const data = new FormData();
  for (const [id, value, previous] of rows) {
    data.append("technicianId", id);
    data.set(`start-${id}`, value);
    data.set(`previous-${id}`, previous);
  }
  return data;
}

describe("start times form (B9)", () => {
  it("returns only the rows that changed, including a cleared one", () => {
    expect(parseStartTimesForm(form([A, "07:30", "07:30"], [B, "", "08:00"]))).toEqual({
      kind: "ok",
      changes: [{ technicianId: B, previous: "08:00", startTime: null }],
    });
    expect(parseStartTimesForm(form([A, "07:45", ""]))).toEqual({
      kind: "ok",
      changes: [{ technicianId: A, previous: null, startTime: "07:45" }],
    });
  });

  it.each([
    ["07:40", "Kies een uur per kwartier, bv. 07:30 of 07:45."],
    ["04:45", "Dit uur kan niet: kies een uur tussen 05:00 en 12:00."],
    ["12:15", "Dit uur kan niet: kies een uur tussen 05:00 en 12:00."],
    ["?", "Kies een startuur, bv. 07:30."],
  ])("refuses %s with its own message", (value, message) => {
    expect(parseStartTimesForm(form([A, value, ""], [B, "07:30", ""]))).toEqual({
      kind: "invalid",
      fieldErrors: { [A]: message },
    });
  });

  it("does not judge an untouched row, also when it is outside today's bounds", () => {
    expect(parseStartTimesForm(form([A, "04:00", "04:00"]))).toEqual({ kind: "ok", changes: [] });
  });

  it("refuses a form that the page did not make", () => {
    expect(parseStartTimesForm(new FormData())).toEqual({ kind: "unknown-form" });
    expect(parseStartTimesForm(form(["geen-uuid", "07:30", ""]))).toEqual({
      kind: "unknown-form",
    });
    expect(parseStartTimesForm(form([A, "07:30", "vroeg"]))).toEqual({ kind: "unknown-form" });
  });
});
