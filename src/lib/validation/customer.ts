import { CUSTOMER_KINDS, PACKAGE_CUSTOMER_NUMBER_MAX_LENGTH } from "@/lib/customers/kinds";
import { normalizeEnterpriseNumber } from "@/lib/invoicing/enterprise-number";
import { TEXT_LIMITS } from "@/lib/tasks/limits";
import { z } from "@/lib/zod";

import {
  BELGIAN_POSTAL_CODE,
  CONTROL_CHARACTERS,
  optionalField,
  optionalText,
  requiredText,
} from "./fields";
import { CUSTOMER_MESSAGES } from "./messages";

const isPostalCodeOrNull = (value: string | null) =>
  value === null || BELGIAN_POSTAL_CODE.test(value);
const isPlainTextOrNull = (value: string | null) =>
  value === null || !CONTROL_CHARACTERS.test(value);

/**
 * Who the customer is and how to reach him: what the "Nieuwe klant" block of B2 also asks. Only
 * the name is required. Empty optional fields become `null`.
 */
export const customerContactSchema = z.object({
  name: requiredText(CUSTOMER_MESSAGES.nameRequired, TEXT_LIMITS.name, CUSTOMER_MESSAGES.tooLong),
  street: optionalText(TEXT_LIMITS.street, CUSTOMER_MESSAGES.tooLong),
  postalCode: optionalText(10, CUSTOMER_MESSAGES.postalCodeInvalid).refine(isPostalCodeOrNull, {
    error: CUSTOMER_MESSAGES.postalCodeInvalid,
  }),
  city: optionalText(TEXT_LIMITS.city, CUSTOMER_MESSAGES.tooLong),
  phone: optionalText(TEXT_LIMITS.phone, CUSTOMER_MESSAGES.tooLong),
  email: optionalText(TEXT_LIMITS.email, CUSTOMER_MESSAGES.emailInvalid).refine(
    (value) => value === null || z.email().safeParse(value).success,
    { error: CUSTOMER_MESSAGES.emailInvalid },
  ),
  notes: optionalText(TEXT_LIMITS.longText, CUSTOMER_MESSAGES.tooLong),
});

/** An optional line of text that goes to the accounting package. */
function billingText(max: number) {
  return optionalText(max, CUSTOMER_MESSAGES.tooLong).refine(isPlainTextOrNull, {
    error: CUSTOMER_MESSAGES.specialCharacters,
  });
}

/** `BE 0000.000.097` and the like become the 10 digits; anything else is refused (US-65 AC-4). */
const enterpriseNumber = optionalText(30, CUSTOMER_MESSAGES.enterpriseNumberInvalid).transform(
  (value, context) => {
    if (value === null) {
      return null;
    }
    const digits = normalizeEnterpriseNumber(value);
    if (digits === null) {
      context.addIssue({ code: "custom", message: CUSTOMER_MESSAGES.enterpriseNumberInvalid });
      return z.NEVER;
    }
    return digits;
  },
);

/**
 * A customer as the customer form (design B6) saves it: the contact details and what the
 * invoicing needs (US-65). All of the latter may be left empty: a missing detail is a problem of
 * an invoice proposal, not of saving the customer.
 */
export const customerSchema = customerContactSchema.extend({
  customerKind: optionalField(z.enum(CUSTOMER_KINDS, { error: CUSTOMER_MESSAGES.kindInvalid })),
  enterpriseNumber,
  billingStreet: billingText(TEXT_LIMITS.street),
  billingPostalCode: optionalText(10, CUSTOMER_MESSAGES.postalCodeInvalid).refine(
    isPostalCodeOrNull,
    { error: CUSTOMER_MESSAGES.postalCodeInvalid },
  ),
  billingCity: billingText(TEXT_LIMITS.city),
  packageCustomerNumber: billingText(PACKAGE_CUSTOMER_NUMBER_MAX_LENGTH),
});

/** For a customer with a separate billing address: then all three parts of it are needed. */
export const customerWithBillingAddressSchema = customerSchema.extend({
  billingStreet: requiredText(
    CUSTOMER_MESSAGES.billingStreetRequired,
    TEXT_LIMITS.street,
    CUSTOMER_MESSAGES.tooLong,
  ).refine(isPlainTextOrNull, { error: CUSTOMER_MESSAGES.specialCharacters }),
  billingPostalCode: requiredText(
    CUSTOMER_MESSAGES.billingPostalCodeRequired,
    10,
    CUSTOMER_MESSAGES.postalCodeInvalid,
  ).refine(isPostalCodeOrNull, { error: CUSTOMER_MESSAGES.postalCodeInvalid }),
  billingCity: requiredText(
    CUSTOMER_MESSAGES.billingCityRequired,
    TEXT_LIMITS.city,
    CUSTOMER_MESSAGES.tooLong,
  ).refine(isPlainTextOrNull, { error: CUSTOMER_MESSAGES.specialCharacters }),
});

export type CustomerContactInput = z.infer<typeof customerContactSchema>;
export type CustomerInput = z.infer<typeof customerSchema>;
