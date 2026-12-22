import { describe, expect, it } from "vitest";

import { MAX_OVERVIEW_ROWS } from "@/lib/validation/task-overview";

import { OVERVIEW_LIMIT_MESSAGES } from "./overview-messages";

describe("OVERVIEW_LIMIT_MESSAGES", () => {
  it("says what is cut off and what to do, with a period", () => {
    expect(OVERVIEW_LIMIT_MESSAGES.tooMany(true)).toBe(
      "Er zijn meer dan 2\u00a0000 taken in deze periode. Kies een kortere periode of een filter.",
    );
  });

  it("does not talk about a period when there is none", () => {
    expect(OVERVIEW_LIMIT_MESSAGES.tooMany(false)).toBe(
      "Er zijn meer dan 2\u00a0000 taken in dit overzicht. Kies een kortere periode of een filter.",
    );
  });

  it("names the limit that the code uses", () => {
    expect(MAX_OVERVIEW_ROWS).toBe(2000);
    expect(OVERVIEW_LIMIT_MESSAGES.range(51, 100, 2, 40)).toBe(
      "Taken 51 tot 100 van de eerste 2\u00a0000 (pagina 2 van 40)",
    );
  });
});
