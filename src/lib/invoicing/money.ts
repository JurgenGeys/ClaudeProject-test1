/**
 * Exact money arithmetic of the invoice proposals (design facturatie chapter 6, assumption A84).
 * Amounts are whole euro cents, quantities are hundredths (1,5 = 150) and the VAT rate is in
 * basis points, so no amount is ever a fraction. Rounding is half up.
 */

/** 21 % VAT on every line and for every customer (decided by Jurgen, V64 and #269 O-2). */
export const VAT_RATE_BASIS_POINTS = 2100;

/** Divides two non-negative integers and rounds half up, without a fraction in between. */
function divideHalfUp(dividend: number, divisor: number): number {
  const shifted = dividend + Math.floor(divisor / 2);
  return (shifted - (shifted % divisor)) / divisor;
}

function assertAmount(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer: ${value}`);
  }
}

/** Quantity times unit price, rounded to the cent. Negative input (a discount) is refused. */
export function lineAmountCents(quantityHundredths: number, unitPriceCents: number): number {
  assertAmount(quantityHundredths, "quantityHundredths");
  assertAmount(unitPriceCents, "unitPriceCents");
  const product = quantityHundredths * unitPriceCents;
  assertAmount(product, "line product");
  return divideHalfUp(product, 100);
}

/** VAT on the sum of the lines (not per line), rounded to the cent. */
export function vatCents(subtotalCents: number): number {
  assertAmount(subtotalCents, "subtotalCents");
  const product = subtotalCents * VAT_RATE_BASIS_POINTS;
  assertAmount(product, "VAT product");
  return divideHalfUp(product, 10_000);
}

/** Worked minutes (per quarter) as hundredths of an hour: 15 becomes 25. Always exact. */
export function minutesToHundredths(minutes: number): number {
  assertAmount(minutes, "minutes");
  if (minutes % 15 !== 0) {
    throw new RangeError(`Minutes must be a multiple of 15: ${minutes}`);
  }
  return (minutes / 15) * 25;
}

export type DecimalParse =
  | { ok: true; hundredths: number }
  | {
      ok: false;
      reason:
        "empty" | "invalid" | "negative" | "too_many_decimals" | "too_large" | "thousands_point";
    };

/**
 * Text with a decimal comma or point (`"1,5"`, `"12.50"`) as hundredths, read digit by digit
 * (never `parseFloat`). There are no thousands separators, so `"1.250"` is refused.
 */
export function parseDecimalToHundredths(text: string): DecimalParse {
  const trimmed = text.trim();
  if (trimmed === "") {
    return { ok: false, reason: "empty" };
  }
  const match = /^(-?)(\d+)(?:[.,](\d+))?$/.exec(trimmed);
  if (!match) {
    return { ok: false, reason: "invalid" };
  }
  const [, sign, whole, decimals = ""] = match;
  if (sign) {
    return { ok: false, reason: "negative" };
  }
  if (decimals.length > 2) {
    return { ok: false, reason: "too_many_decimals" };
  }
  const hundredths = Number(whole + decimals.padEnd(2, "0"));
  return Number.isSafeInteger(hundredths)
    ? { ok: true, hundredths }
    : { ok: false, reason: "too_large" };
}

/**
 * Thousands grouped with spaces (`"10 000"`), as `formatEuro` writes them. Only a space or a hard
 * space: a tab or a line break does not group.
 */
const SPACE_GROUPED = /^-?\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?=$|[.,])/;

/** Thousands grouped with points (`"1.250"`): `"1.250,00"`, or `"1.250"` with 3 "decimals". */
const POINT_GROUPED = /^-?[1-9]\d{0,2}(?:\.\d{3})+(?:,\d*)?$/;

/**
 * An amount as typed (`"12,50"`, `"12.50"`, `"€ 12,50"`, `"10 000,00"`) as cents. A point is the
 * decimal sign, so points between thousands are refused with a reason of their own (#386).
 */
export function parseEuroToCents(text: string): DecimalParse {
  const amount = text
    .trim()
    .replace(/^€/, "")
    .trim()
    .replace(SPACE_GROUPED, (grouped) => grouped.replace(/[ \u00a0\u202f]/g, ""));
  return POINT_GROUPED.test(amount)
    ? { ok: false, reason: "thousands_point" }
    : parseDecimalToHundredths(amount);
}

const NO_BREAK_SPACE = "\u00a0";

/** `€ 1 234,56`, with hard spaces (design facturatie chapter 3); never negative here. */
export function formatEuro(cents: number): string {
  assertAmount(cents, "cents");
  const digits = String(cents).padStart(3, "0");
  const euros = digits.slice(0, -2).replace(/\B(?=(\d{3})+$)/g, NO_BREAK_SPACE);
  return `€${NO_BREAK_SPACE}${euros},${digits.slice(-2)}`;
}

/** `2`, `1,5`, `0,25`: a quantity without needless zeros (design facturatie chapter 3). */
export function formatQuantity(hundredths: number): string {
  assertAmount(hundredths, "hundredths");
  const digits = String(hundredths).padStart(3, "0");
  const whole = digits.slice(0, -2);
  const decimals = digits.slice(-2);
  if (decimals === "00") {
    return whole;
  }
  return `${whole},${decimals.endsWith("0") ? decimals[0] : decimals}`;
}
