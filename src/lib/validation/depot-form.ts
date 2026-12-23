import { depotSchema, type DepotInput } from "./depot";
import { versionSchema } from "./update-task";

/** The fields of the depot block of B9; the names of the form fields and of `fieldErrors`. */
export const DEPOT_FORM_FIELDS = ["street", "postalCode", "city"] as const;
export type DepotFormField = (typeof DEPOT_FORM_FIELDS)[number];
export type DepotFieldErrors = Partial<Record<DepotFormField, string>>;

/** `version` is empty when the page showed no depot. */
export type DepotFormRaw = Record<DepotFormField | "version", string>;

export type DepotFormParse =
  { ok: true; data: DepotInput } | { ok: false; fieldErrors: DepotFieldErrors };

/** Reads the known fields of the form as text. */
export function readDepotForm(formData: FormData): DepotFormRaw {
  const raw = {} as DepotFormRaw;
  for (const field of ["version", ...DEPOT_FORM_FIELDS] as const) {
    const value = formData.get(field);
    raw[field] = typeof value === "string" ? value : "";
  }
  return raw;
}

/**
 * The version the form was opened with: `null` for "no depot yet", `undefined` when the text is
 * not a version at all (not a form the page made; treated like a depot that changed).
 */
export function depotVersionOf(raw: Pick<DepotFormRaw, "version">): string | null | undefined {
  if (raw.version === "") {
    return null;
  }
  const parsed = versionSchema.safeParse(raw.version);
  return parsed.success ? parsed.data : undefined;
}

/** Validates the address with `depotSchema`; one message per wrong field. */
export function parseDepotForm(raw: DepotFormRaw): DepotFormParse {
  const parsed = depotSchema.safeParse(raw);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }
  const fieldErrors: DepotFieldErrors = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0]) as DepotFormField;
    fieldErrors[key] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}
