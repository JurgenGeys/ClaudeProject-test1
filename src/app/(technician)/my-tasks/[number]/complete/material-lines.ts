/** The list of chosen materials on T3, without React: adding, stepping and what is sent. */
import { MAX_MATERIALS_PER_COMPLETION, type Unit } from "@/lib/invoicing/constants";
import { MAX_QUANTITY_HUNDREDTHS } from "@/lib/invoicing/limits";
import { formatQuantity } from "@/lib/invoicing/money";
import { MATERIAL_MESSAGES } from "@/lib/validation/materials";

export type ChosenMaterial = {
  /** Only for the list on the screen. */
  key: string;
  /** `null` for "ander materiaal". */
  priceItemId: string | null;
  description: string;
  unit: Unit;
  quantityHundredths: number;
};

export type NewMaterial = Omit<ChosenMaterial, "key">;

/** One step of − and +. */
export const ONE = 100;

export const canStep = (quantityHundredths: number, step: number): boolean =>
  quantityHundredths + step >= 1 && quantityHundredths + step <= MAX_QUANTITY_HUNDREDTHS;

/**
 * Adds a chosen material. The same material from the list counts up on its own line; "ander
 * materiaal" always gets a line of its own. A string is the reason it was not added.
 */
export function addMaterial(
  lines: readonly ChosenMaterial[],
  added: NewMaterial,
  key: string,
): ChosenMaterial[] | string {
  const same = added.priceItemId
    ? lines.find((line) => line.priceItemId === added.priceItemId)
    : undefined;
  if (same) {
    const total = same.quantityHundredths + added.quantityHundredths;
    return total > MAX_QUANTITY_HUNDREDTHS
      ? "Het aantal mag hoogstens 999,99 zijn."
      : lines.map((line) => (line === same ? { ...line, quantityHundredths: total } : line));
  }
  return lines.length >= MAX_MATERIALS_PER_COMPLETION
    ? MATERIAL_MESSAGES.tooMany
    : [...lines, { ...added, key }];
}

/** The value of the hidden field `materials`: what was chosen and how much, never a price. */
export function materialsField(lines: readonly ChosenMaterial[]): string {
  return JSON.stringify(
    lines.map((line) => {
      const quantity = formatQuantity(line.quantityHundredths);
      return line.priceItemId
        ? { priceItemId: line.priceItemId, quantity }
        : { description: line.description, unit: line.unit, quantity };
    }),
  );
}
