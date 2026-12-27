/**
 * Lines and totals of an invoice proposal from the data of a task and the prices of the day of
 * the work (design facturatie chapter 6). Pure: looking up the prices and storing the result
 * happen elsewhere. There are no other lines than labour and material: no travel, minimum or
 * fixed fee (US-63 AC-6).
 */
import type { Unit } from "./constants";
import { lineAmountCents, minutesToHundredths, VAT_RATE_BASIS_POINTS, vatCents } from "./money";

export type { Unit };
export type LineKind = "labour" | "material" | "extra";
/** `free`: typed price of "ander materiaal"; `manual`: a price the back office changed. */
export type PriceSource = "list" | "manual" | "free" | "missing";

export interface ProposalLine {
  kind: LineKind;
  description: string;
  unit: Unit;
  quantityHundredths: number;
  /** `null` is "no price yet", which is not the same as € 0,00. */
  unitPriceCents: number | null;
  priceSource: PriceSource;
  /** `null` as long as there is no price. */
  amountCents: number | null;
  /** A struck line stays visible but does not count. */
  isRemoved: boolean;
}

export interface MaterialInput {
  /** `list`: from the price list; `free`: "ander materiaal" typed by the technician. */
  source: "list" | "free";
  description: string;
  unit: Unit;
  quantityHundredths: number;
  unitPriceCents: number | null;
}

export interface TaskInput {
  workedMinutes: number;
  /** The correction of the back office; it counts instead of the worked minutes. */
  correctedMinutes: number | null;
  /** Hourly rate of the day of the work, `null` when there is none. */
  hourlyRateCents: number | null;
  materials: readonly MaterialInput[];
}

export interface ProposalTotals {
  subtotalCents: number;
  vatRateBasisPoints: number;
  vatCents: number;
  totalCents: number;
}

export const LABOUR_DESCRIPTION = "Arbeid";

function buildLine(
  line: Pick<ProposalLine, "kind" | "description" | "unit" | "quantityHundredths">,
  unitPriceCents: number | null,
  source: "list" | "free",
): ProposalLine {
  const hasPrice = unitPriceCents !== null;
  return {
    ...line,
    unitPriceCents,
    priceSource: hasPrice ? source : "missing",
    amountCents: hasPrice ? lineAmountCents(line.quantityHundredths, unitPriceCents) : null,
    isRemoved: false,
  };
}

/** The labour line first, then one line per material in the given order. */
export function calculateLines(task: TaskInput): ProposalLine[] {
  const minutes = task.correctedMinutes ?? task.workedMinutes;
  const labour = buildLine(
    {
      kind: "labour",
      description: LABOUR_DESCRIPTION,
      unit: "hour",
      quantityHundredths: minutesToHundredths(minutes),
    },
    task.hourlyRateCents,
    "list",
  );
  const materials = task.materials.map(
    ({ source, description, unit, quantityHundredths, unitPriceCents }) =>
      buildLine(
        { kind: "material", description, unit, quantityHundredths },
        unitPriceCents,
        source,
      ),
  );
  return [labour, ...materials];
}

/**
 * Totals of the lines that are not struck, or `null` while one of them has no price. The amounts
 * are computed again from quantity and price, so a stored or submitted amount is never trusted.
 */
export function calculateTotals(
  lines: readonly Pick<ProposalLine, "quantityHundredths" | "unitPriceCents" | "isRemoved">[],
): ProposalTotals | null {
  let subtotalCents = 0;
  for (const line of lines) {
    if (line.isRemoved) continue;
    if (line.unitPriceCents === null) return null;
    subtotalCents += lineAmountCents(line.quantityHundredths, line.unitPriceCents);
  }
  const vat = vatCents(subtotalCents);
  return {
    subtotalCents,
    vatRateBasisPoints: VAT_RATE_BASIS_POINTS,
    vatCents: vat,
    totalCents: subtotalCents + vat,
  };
}
