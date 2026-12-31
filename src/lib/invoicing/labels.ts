/** The Dutch names of the fixed values of the invoicing (design facturatie, "Enums"). */
import type { Unit } from "./constants";
import { formatQuantity } from "./money";

export const UNIT_LABELS: Record<Unit, string> = {
  hour: "uur",
  piece: "stuk",
  meter: "meter",
  kilogram: "kilogram",
};

/** The unit next to a number or after "per": "stuk", "meter", "kg". */
export function quantityUnitName(unit: Unit): string {
  return unit === "kilogram" ? "kg" : UNIT_LABELS[unit];
}

/** "1 stuk", "2 stuks", "1,5 meter", "2 kg": a quantity with its unit, as people write it. */
export function quantityLabel(quantityHundredths: number, unit: Unit): string {
  const plural = unit === "piece" && quantityHundredths !== 100 ? "s" : "";
  return `${formatQuantity(quantityHundredths)} ${quantityUnitName(unit)}${plural}`;
}
