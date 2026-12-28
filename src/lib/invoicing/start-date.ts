import "server-only";

import { brusselsDayKey } from "@/lib/time/format";
import { z } from "@/lib/zod";

const startDateSchema = z.iso.date();

/**
 * The first day of work that is invoiced through proposals (A87), set per installation in
 * `INVOICING_START_DATE` (`YYYY-MM-DD`). Missing or not an existing date means: the invoicing is
 * off (never an error, and never a guessed date).
 */
export function getInvoicingStartDate(): string | undefined {
  const parsed = startDateSchema.safeParse(process.env.INVOICING_START_DATE?.trim());
  return parsed.success ? parsed.data : undefined;
}

/**
 * The first day from which a price may be valid: the start of the invoicing, or today (in
 * Belgium) while that is not set. A day in the past that is after the start date stays allowed.
 */
export function earliestPriceDate(now: Date = new Date()): string {
  return getInvoicingStartDate() ?? brusselsDayKey(now);
}
