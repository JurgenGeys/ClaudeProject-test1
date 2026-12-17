import { describe, expect, it } from "vitest";

import { changedTaskFields, type TaskFieldValues } from "./changed-fields";

const before: TaskFieldValues = {
  customerId: "c1",
  locationStreet: "Kerkstraat 12",
  locationPostalCode: "2310",
  locationCity: "Rijkevorsel",
  workType: "maintenance",
  instructions: "Jaarlijks onderhoud",
  scheduledDate: "2026-12-01",
  startTime: "14:00:00",
  estimatedMinutes: 60,
  assigneeId: "t1",
};

describe("changedTaskFields", () => {
  it("is empty when nothing changed, also when the time only differs in its seconds", () => {
    expect(changedTaskFields(before, { ...before, startTime: "14:00" })).toEqual([]);
  });

  it("names each field that changed, in the order of the form, and no values", () => {
    const after: TaskFieldValues = {
      ...before,
      customerId: "c2",
      locationCity: "Merksplas",
      instructions: "Andere tekst",
      startTime: "15:15",
      estimatedMinutes: null,
      assigneeId: null,
    };
    const names = changedTaskFields(before, after);
    expect(names).toEqual([
      "customer",
      "location_city",
      "instructions",
      "start_time",
      "estimated_minutes",
      "assignee",
    ]);
    expect(JSON.stringify(names)).not.toContain("Merksplas");
  });

  it("sees a change of every single field", () => {
    const changes: [Partial<TaskFieldValues>, string][] = [
      [{ locationStreet: "x" }, "location_street"],
      [{ locationPostalCode: "2000" }, "location_postal_code"],
      [{ workType: "repair" }, "work_type"],
      [{ scheduledDate: "2026-12-02" }, "scheduled_date"],
    ];
    for (const [change, name] of changes) {
      expect(changedTaskFields(before, { ...before, ...change })).toEqual([name]);
    }
  });
});
