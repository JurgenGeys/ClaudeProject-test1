import { formatCount } from "@/lib/format-count";
import { MAX_OVERVIEW_ROWS } from "@/lib/validation/task-overview";

/** Texts of the limit of the task overview (design B1, "Bovengrens"). Dutch, for end users. */
export const OVERVIEW_LIMIT_MESSAGES = {
  /**
   * Above the list when it holds more than `MAX_OVERVIEW_ROWS` tasks. With a period it says "in
   * deze periode"; without one the list has no period, and "in dit overzicht" is what is true.
   */
  tooMany: (withPeriod: boolean) =>
    `Er zijn meer dan ${formatCount(MAX_OVERVIEW_ROWS)} taken ${withPeriod ? "in deze periode" : "in dit overzicht"}. Kies een kortere periode of een filter.`,
  /** The line under the list: "Taken 1 tot 50 van de eerste 2 000 (pagina 1 van 40)". */
  range: (first: number, last: number, page: number, pageCount: number) =>
    `Taken ${first} tot ${last} van de eerste ${formatCount(MAX_OVERVIEW_ROWS)} (pagina ${page} van ${pageCount})`,
} as const;
