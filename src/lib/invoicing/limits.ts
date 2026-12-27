/**
 * Limits on the input of prices and lines (assumption A85) and their Zod schemas. The database
 * checks of the later build tasks use the same numbers as a safety net.
 */
import { requiredText } from "@/lib/validation/fields";
import { z } from "@/lib/zod";

import { type DecimalParse, parseDecimalToHundredths, parseEuroToCents } from "./money";

/** € 10 000,00 per unit. € 0,00 is allowed. */
export const MAX_UNIT_PRICE_CENTS = 1_000_000;
/** 999,99; a quantity is more than 0. */
export const MAX_QUANTITY_HUNDREDTHS = 99_999;
/** "Ander materiaal" and an added line. */
export const DESCRIPTION_MAX_LENGTH = 200;

// The messages (design facturatie F1 and F4) live here, next to the limits they name.
const PRICE_MESSAGES = {
  required: "Vul een prijs in.",
  negative: "Een prijs kan niet negatief zijn.",
  tooManyDecimals: "Gebruik hoogstens 2 cijfers na de komma.",
  tooHigh: "De prijs mag hoogstens € 10 000,00 zijn.",
};

const QUANTITY_MESSAGES = {
  required: "Vul een aantal groter dan 0 in.",
  negative: "Vul een aantal groter dan 0 in.",
  tooManyDecimals: "Gebruik hoogstens 2 cijfers na de komma.",
  tooHigh: "Het aantal mag hoogstens 999,99 zijn.",
};

const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/;

interface DecimalRules {
  parse: (text: string) => DecimalParse;
  min: number;
  max: number;
  messages: Record<"required" | "negative" | "tooManyDecimals" | "tooHigh", string>;
}

/** A form field with at most 2 decimals, as hundredths within the bounds. */
function decimalField({ parse, min, max, messages }: DecimalRules) {
  const reasonMessages = {
    empty: messages.required,
    invalid: messages.required,
    negative: messages.negative,
    too_many_decimals: messages.tooManyDecimals,
    too_large: messages.tooHigh,
  };
  return z.string({ error: messages.required }).transform((text, context) => {
    const result = parse(text);
    let message: string;
    if (!result.ok) {
      message = reasonMessages[result.reason];
    } else if (result.hundredths < min) {
      message = messages.required;
    } else if (result.hundredths > max) {
      message = messages.tooHigh;
    } else {
      return result.hundredths;
    }
    context.addIssue({ code: "custom", message });
    return z.NEVER;
  });
}

/** A unit price or hourly rate as typed, as cents. */
export const unitPriceSchema = decimalField({
  parse: parseEuroToCents,
  min: 0,
  max: MAX_UNIT_PRICE_CENTS,
  messages: PRICE_MESSAGES,
});

/** A quantity as typed, as hundredths. */
export const quantitySchema = decimalField({
  parse: parseDecimalToHundredths,
  min: 1,
  max: MAX_QUANTITY_HUNDREDTHS,
  messages: QUANTITY_MESSAGES,
});

/** Description of "ander materiaal" or of an added line: one line of plain text. */
export const lineDescriptionSchema = requiredText(
  "Vul een omschrijving in.",
  DESCRIPTION_MAX_LENGTH,
  `De omschrijving is te lang. Houd het korter dan ${DESCRIPTION_MAX_LENGTH} tekens.`,
).refine((value) => !CONTROL_CHARACTERS.test(value), {
  error: "Gebruik geen speciale tekens.",
});
