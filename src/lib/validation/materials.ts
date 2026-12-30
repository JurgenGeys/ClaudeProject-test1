/**
 * The material lines of "Taak afmelden" (design facturatie T3). Used by the dialog in the browser
 * and again by the server. A line never carries a price: unknown keys are dropped.
 */
import {
  DESCRIPTION_MAX_LENGTH,
  MAX_MATERIALS_PER_COMPLETION,
  materialUnits,
} from "@/lib/invoicing/constants";
import { quantitySchema } from "@/lib/invoicing/limits";
import { z } from "@/lib/zod";

import { CONTROL_CHARACTERS, requiredText } from "./fields";

export const MATERIAL_MESSAGES = {
  descriptionRequired: "Beschrijf het materiaal.",
  descriptionTooLong: `De omschrijving is te lang. Houd het korter dan ${DESCRIPTION_MAX_LENGTH} tekens.`,
  specialCharacters: "Gebruik geen speciale tekens.",
  unitRequired: "Kies een eenheid.",
  tooMany: `Je kan hoogstens ${MAX_MATERIALS_PER_COMPLETION} materialen toevoegen. Zet de rest in de notities.`,
} as const;

export const materialDescriptionSchema = requiredText(
  MATERIAL_MESSAGES.descriptionRequired,
  DESCRIPTION_MAX_LENGTH,
  MATERIAL_MESSAGES.descriptionTooLong,
).refine((value) => !CONTROL_CHARACTERS.test(value), {
  error: MATERIAL_MESSAGES.specialCharacters,
});

export const materialUnitSchema = z.enum(materialUnits, { error: MATERIAL_MESSAGES.unitRequired });

const listedLine = z
  .object({ priceItemId: z.uuid(), quantity: quantitySchema })
  .transform(({ priceItemId, quantity }) => ({ priceItemId, quantityHundredths: quantity }));

const freeLine = z
  .object({
    description: materialDescriptionSchema,
    unit: materialUnitSchema,
    quantity: quantitySchema,
  })
  .transform(({ description, unit, quantity }) => ({
    description,
    unit,
    quantityHundredths: quantity,
  }));

export type ListedMaterialInput = z.output<typeof listedLine>;
export type FreeMaterialInput = z.output<typeof freeLine>;
/** A validated material line: from the price list, or "ander materiaal". */
export type MaterialInput = ListedMaterialInput | FreeMaterialInput;

export type MaterialsParse =
  | { ok: true; materials: MaterialInput[] }
  /** Not a list that this page made. */
  | { ok: false; kind: "invalid-form" }
  | { ok: false; kind: "field"; message: string };

function decodeList(value: unknown): unknown[] | null {
  if (value === null || value === "") {
    return [];
  }
  if (typeof value !== "string") {
    return null;
  }
  try {
    const decoded: unknown = JSON.parse(value);
    return Array.isArray(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

/** Reads the field `materials` (a JSON list); an absent field means no materials. */
export function parseMaterials(value: unknown): MaterialsParse {
  const list = decodeList(value);
  if (!list) {
    return { ok: false, kind: "invalid-form" };
  }
  if (list.length > MAX_MATERIALS_PER_COMPLETION) {
    return { ok: false, kind: "field", message: MATERIAL_MESSAGES.tooMany };
  }
  const materials: MaterialInput[] = [];
  const listed = new Set<string>();
  for (const line of list) {
    if (typeof line !== "object" || line === null) {
      return { ok: false, kind: "invalid-form" };
    }
    const fromList = "priceItemId" in line;
    const parsed = (fromList ? listedLine : freeLine).safeParse(line);
    if (!parsed.success) {
      return { ok: false, kind: "field", message: parsed.error.issues[0]!.message };
    }
    if ("priceItemId" in parsed.data) {
      // The page adds up the same material into one line.
      if (listed.has(parsed.data.priceItemId)) {
        return { ok: false, kind: "invalid-form" };
      }
      listed.add(parsed.data.priceItemId);
    }
    materials.push(parsed.data);
  }
  return { ok: true, materials };
}
