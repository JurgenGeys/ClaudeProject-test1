import { customerSchema, customerWithBillingAddressSchema, type CustomerInput } from "./customer";
import { parseCustomerId } from "./customer-list";
import { versionSchema } from "./update-task";

/**
 * The form of "Klant aanmaken / bewerken" (design B6) as the browser sends it: every field is
 * text. The names are the names of the form fields; `fieldErrors` of the action use the same
 * keys, so a message always ends up under the field it belongs to.
 */
export const CUSTOMER_FORM_FIELDS = [
  "name",
  "street",
  "postalCode",
  "city",
  "phone",
  "email",
  "notes",
  "customerKind",
  "enterpriseNumber",
  "billingStreet",
  "billingPostalCode",
  "billingCity",
  "packageCustomerNumber",
] as const;
export type CustomerFormField = (typeof CUSTOMER_FORM_FIELDS)[number];

/**
 * `id` and `version` are not fields of the customer: the edit form carries the id of the customer
 * and the `updated_at` it was opened with (see `updateCustomerFields`); both are empty on a new one.
 * `billingDiffers` is the checkbox "Het facturatieadres verschilt van het klantadres": `"on"` or empty.
 */
export type CustomerFormRaw = Record<CustomerFormField, string> & {
  id: string;
  version: string;
  billingDiffers: string;
};
export type CustomerFieldErrors = Partial<Record<CustomerFormField, string>>;

export type CustomerFormParse =
  { ok: true; data: CustomerInput } | { ok: false; fieldErrors: CustomerFieldErrors };

/** Reads the known fields of the form as text (empty when the form did not send one). */
export function readCustomerForm(formData: FormData): CustomerFormRaw {
  const raw = { id: "", version: "", billingDiffers: "" } as CustomerFormRaw;
  for (const field of ["id", "version", "billingDiffers", ...CUSTOMER_FORM_FIELDS] as const) {
    const value = formData.get(field);
    raw[field] = typeof value === "string" ? value : "";
  }
  return raw;
}

/** The customer id of a form that edits a customer; `null` when it is missing or not a UUID. */
export function customerIdOf(raw: Pick<CustomerFormRaw, "id">): string | null {
  return parseCustomerId(raw.id);
}

/**
 * The version of a form that edits a customer (`2026-11-25T18:44:00.123456Z`, the format of
 * `customerVersion`); `null` when it is missing or not in that format, so the database cast never
 * fails on it. The form is then not a form that the page made: treated like a customer that changed.
 */
export function customerVersionOf(raw: Pick<CustomerFormRaw, "version">): string | null {
  const parsed = versionSchema.safeParse(raw.version);
  return parsed.success ? parsed.data : null;
}

/**
 * Validates the fields of the customer on the server with `customerSchema`. Fields that do not
 * apply are dropped, not checked: the enterprise number of someone who is not a business, and the
 * billing address when it does not differ (US-65 AC-1, AC-2). Reports every wrong field at once,
 * one message per field.
 */
export function parseCustomerForm(raw: CustomerFormRaw): CustomerFormParse {
  const differs = raw.billingDiffers !== "";
  const schema = differs ? customerWithBillingAddressSchema : customerSchema;
  const parsed = schema.safeParse({
    ...raw,
    enterpriseNumber: raw.customerKind === "business" ? raw.enterpriseNumber : "",
    ...(differs ? {} : { billingStreet: "", billingPostalCode: "", billingCity: "" }),
  });
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }
  const fieldErrors: CustomerFieldErrors = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0]) as CustomerFormField;
    if ((CUSTOMER_FORM_FIELDS as readonly string[]).includes(key) && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return { ok: false, fieldErrors };
}
