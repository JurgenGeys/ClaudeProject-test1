import { describe, expect, it } from "vitest";

import { DEPOT_SETTINGS_MESSAGES } from "./labels";

describe("messages of B9", () => {
  it("counts the technicians and the fields in correct Dutch", () => {
    expect(DEPOT_SETTINGS_MESSAGES.startTimesSaved(0)).toBe("Startuur bewaard.");
    expect(DEPOT_SETTINGS_MESSAGES.startTimesSaved(1)).toBe("Startuur bewaard voor 1 technieker.");
    expect(DEPOT_SETTINGS_MESSAGES.startTimesSaved(2)).toBe("Startuur bewaard voor 2 techniekers.");
    expect(DEPOT_SETTINGS_MESSAGES.notSaved(1)).toBe(
      "Er is niets bewaard. Kijk het gemarkeerde veld na.",
    );
    expect(DEPOT_SETTINGS_MESSAGES.notSaved(3)).toBe(
      "Er is niets bewaard. Kijk de 3 gemarkeerde velden na.",
    );
  });
});
