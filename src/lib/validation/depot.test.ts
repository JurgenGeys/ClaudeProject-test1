import { describe, expect, it } from "vitest";

import { TEXT_LIMITS } from "@/lib/tasks/limits";

import { depotSchema } from "./depot";
import { TASK_MESSAGES } from "./messages";

const valid = { street: "Industriepark 7", postalCode: "2300", city: "Turnhout" };

function messageFor(input: unknown): string | undefined {
  return depotSchema.safeParse(input).error?.issues[0]?.message;
}

describe("depotSchema", () => {
  it("trims the address", () => {
    expect(
      depotSchema.parse({ street: "  Industriepark 7 ", postalCode: " 2300 ", city: "Turnhout " }),
    ).toEqual(valid);
  });

  it.each([
    ["street", "", TASK_MESSAGES.streetRequired],
    ["street", "a".repeat(TEXT_LIMITS.street + 1), TASK_MESSAGES.tooLong],
    ["postalCode", "", TASK_MESSAGES.postalCodeInvalid],
    ["postalCode", "230", TASK_MESSAGES.postalCodeInvalid],
    ["postalCode", "2300 AB", TASK_MESSAGES.postalCodeInvalid],
    ["city", "   ", TASK_MESSAGES.cityRequired],
    ["city", "a".repeat(TEXT_LIMITS.city + 1), TASK_MESSAGES.tooLong],
  ])("refuses %s = %j", (field, value, message) => {
    expect(messageFor({ ...valid, [field]: value })).toBe(message);
  });
});
