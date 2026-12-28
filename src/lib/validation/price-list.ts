/**
 * The forms of the price list (design facturatie F1). Every field is read one by one, so anything
 * else that a request carries is never looked at. The same messages for every price (US-62 AC-8).
 */
import { ARTICLE_CODE_MAX_LENGTH } from "@/lib/invoicing/constants";
import { lineDescriptionSchema, unitPriceSchema } from "@/lib/invoicing/limits";
import { PRICE_LIST_MESSAGES } from "@/lib/invoicing/messages";
import { earliestPriceDate } from "@/lib/invoicing/start-date";
import { z } from "@/lib/zod";

import { isoDate, optionalText } from "./fields";
import { versionSchema } from "./update-task";

export type PriceFormField = "description" | "unit" | "price" | "validFrom" | "articleCode";
export type PriceFieldErrors = Partial<Record<PriceFormField, string>>;

const VALID_FROM_MESSAGE = "Kies een datum 'geldig vanaf'.";

/** The year is bounded: a typing error such as `0027` must not reach the database. */
const validFrom = isoDate(VALID_FROM_MESSAGE)
  .refine((day) => day >= "2000-01-01" && day <= "2100-12-31", { error: VALID_FROM_MESSAGE })
  .refine((day) => day >= earliestPriceDate(), {
    error: () => PRICE_LIST_MESSAGES.validFromTooEarly(earliestPriceDate()),
  });

const articleCode = optionalText(
  ARTICLE_CODE_MAX_LENGTH,
  `De artikelcode is te lang. Houd ze korter dan ${ARTICLE_CODE_MAX_LENGTH} tekens.`,
).refine((value) => value === null || !/[\u0000-\u001F\u007F]/.test(value), {
  error: "Gebruik geen speciale tekens.",
});

/** "Uurtarief wijzigen" and "Prijs wijzigen"; only the rate carries an article code. */
const newPriceSchema = z.object({
  price: unitPriceSchema,
  validFrom,
  articleCode,
});

const newMaterialSchema = z.object({
  description: lineDescriptionSchema,
  unit: z.enum(["piece", "meter", "kilogram"], { error: "Kies een eenheid." }),
  price: unitPriceSchema,
  validFrom,
  articleCode,
});

/** "Materiaal bewerken": the unit is fixed and the price changes only with a new version. */
const materialChangeSchema = z.object({ description: lineDescriptionSchema, articleCode });

export type NewPriceInput = z.output<typeof newPriceSchema>;
export type NewMaterialInput = z.output<typeof newMaterialSchema>;
export type MaterialChangeInput = z.output<typeof materialChangeSchema>;

export type PriceFormParse<T> =
  { ok: true; data: T } | { ok: false; fieldErrors: PriceFieldErrors };

function parseFields<T extends z.ZodObject>(
  schema: T,
  formData: FormData,
): PriceFormParse<z.output<T>> {
  const raw = Object.fromEntries(
    Object.keys(schema.shape).map((field) => [field, formData.get(field)]),
  );
  const parsed = schema.safeParse(raw);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }
  const fieldErrors: PriceFieldErrors = {};
  for (const issue of parsed.error.issues) {
    fieldErrors[issue.path[0] as PriceFormField] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}

export const parseNewPrice = (formData: FormData) => parseFields(newPriceSchema, formData);
export const parseNewMaterial = (formData: FormData) => parseFields(newMaterialSchema, formData);
export const parseMaterialChange = (formData: FormData) =>
  parseFields(materialChangeSchema, formData);

/** The id of a price item in a form; `null` when it is missing or not a UUID. */
export function priceItemIdOf(formData: FormData): string | null {
  const parsed = z.uuid().safeParse(formData.get("id"));
  return parsed.success ? parsed.data : null;
}

/** The `updated_at` of the item as the page read it; `null` when missing or forged. */
export function priceItemVersionOf(formData: FormData): string | null {
  const parsed = versionSchema.safeParse(formData.get("version"));
  return parsed.success ? parsed.data : null;
}
