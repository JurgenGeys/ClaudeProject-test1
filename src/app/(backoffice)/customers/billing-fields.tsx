"use client";

import { useState } from "react";

import { FieldError } from "@/components/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CUSTOMER_KIND_LABELS,
  CUSTOMER_KINDS,
  PACKAGE_CUSTOMER_NUMBER_MAX_LENGTH,
  type CustomerKind,
} from "@/lib/customers/kinds";
import { formatEnterpriseNumber } from "@/lib/invoicing/enterprise-number";
import type { CustomerFieldErrors, CustomerFormField } from "@/lib/validation/customer-form";

/** What is saved of the invoicing details of a customer; everything is empty on a new one. */
export type BillingDetails = {
  customerKind: CustomerKind | null;
  enterpriseNumber: string | null;
  billingStreet: string | null;
  billingPostalCode: string | null;
  billingCity: string | null;
  packageCustomerNumber: string | null;
};

type Props = {
  customer?: BillingDetails;
  errors: CustomerFieldErrors;
  /** The `aria` attributes of a field with a message or a hint. */
  invalid: (field: CustomerFormField, ...extra: string[]) => React.AriaAttributes;
};

/**
 * The block "Facturatie" of the customer form (design facturatie B6, US-65). Fields that do not
 * apply are not rendered, so they are not sent either; the server ignores them anyway.
 */
export function BillingFields({ customer, errors, invalid }: Props) {
  const [kind, setKind] = useState<CustomerKind | null>(customer?.customerKind ?? null);
  const [differs, setDiffers] = useState(Boolean(customer?.billingStreet));

  return (
    <section
      aria-labelledby="customer-billing-heading"
      className="mt-6 border-t border-border pt-5"
    >
      <h2 id="customer-billing-heading" className="text-base font-semibold">
        Facturatie
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Wat het boekhoudpakket nodig heeft om te factureren.
      </p>

      <fieldset
        className="mt-4"
        aria-describedby={errors.customerKind ? "customer-customerKind-error" : undefined}
      >
        <legend className="text-sm font-medium">Soort klant</legend>
        <div className="mt-2 flex flex-wrap gap-3">
          {CUSTOMER_KINDS.map((value) => (
            <label
              key={value}
              className="flex h-11 items-center gap-2 rounded-md border border-input px-4 text-sm"
            >
              <input
                type="radio"
                name="customerKind"
                value={value}
                checked={kind === value}
                onChange={() => setKind(value)}
              />
              {CUSTOMER_KIND_LABELS[value]}
            </label>
          ))}
        </div>
        <FieldError id="customer-customerKind-error" message={errors.customerKind} />
      </fieldset>

      {kind === "business" ? (
        <div className="mt-4">
          <Label htmlFor="customer-enterpriseNumber" className="block">
            Ondernemingsnummer (btw-nummer)
          </Label>
          <Input
            id="customer-enterpriseNumber"
            name="enterpriseNumber"
            defaultValue={
              customer?.enterpriseNumber ? formatEnterpriseNumber(customer.enterpriseNumber) : ""
            }
            placeholder="BE 0000.000.097"
            autoComplete="off"
            {...invalid("enterpriseNumber", "customer-enterpriseNumber-hint")}
            className="mt-1 h-10 max-w-60"
          />
          <p id="customer-enterpriseNumber-hint" className="mt-1 text-xs text-muted-foreground">
            Nodig om een voorstel voor een onderneming goed te keuren.
          </p>
          <FieldError id="customer-enterpriseNumber-error" message={errors.enterpriseNumber} />
        </div>
      ) : null}

      <label className="mt-4 flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="billingDiffers"
          checked={differs}
          onChange={(event) => setDiffers(event.target.checked)}
        />
        Het facturatieadres verschilt van het klantadres
      </label>
      {differs ? (
        <div>
          <fieldset className="mt-2 grid gap-4 sm:grid-cols-[1fr_8rem_1fr]">
            <legend className="sr-only">Facturatieadres</legend>
            <div className="sm:col-span-3">
              <Label htmlFor="customer-billingStreet" className="block">
                Straat en nummer
              </Label>
              <Input
                id="customer-billingStreet"
                name="billingStreet"
                defaultValue={customer?.billingStreet ?? ""}
                autoComplete="off"
                {...invalid("billingStreet")}
                className="mt-1 h-10"
              />
              <FieldError id="customer-billingStreet-error" message={errors.billingStreet} />
            </div>
            <div>
              <Label htmlFor="customer-billingPostalCode" className="block">
                Postcode
              </Label>
              <Input
                id="customer-billingPostalCode"
                name="billingPostalCode"
                defaultValue={customer?.billingPostalCode ?? ""}
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                {...invalid("billingPostalCode")}
                className="mt-1 h-10"
              />
              <FieldError
                id="customer-billingPostalCode-error"
                message={errors.billingPostalCode}
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="customer-billingCity" className="block">
                Gemeente
              </Label>
              <Input
                id="customer-billingCity"
                name="billingCity"
                defaultValue={customer?.billingCity ?? ""}
                autoComplete="off"
                {...invalid("billingCity")}
                className="mt-1 h-10"
              />
              <FieldError id="customer-billingCity-error" message={errors.billingCity} />
            </div>
          </fieldset>
          <p className="mt-2 text-xs text-muted-foreground">
            Bv. de eigenaar of het hoofdkantoor. Het werkadres blijft bij de taak.
          </p>
        </div>
      ) : null}

      <div className="mt-4">
        <Label htmlFor="customer-packageCustomerNumber" className="block">
          Klantnummer in het boekhoudpakket{" "}
          <span className="font-normal text-muted-foreground">(niet verplicht)</span>
        </Label>
        <Input
          id="customer-packageCustomerNumber"
          name="packageCustomerNumber"
          defaultValue={customer?.packageCustomerNumber ?? ""}
          autoComplete="off"
          maxLength={PACKAGE_CUSTOMER_NUMBER_MAX_LENGTH}
          {...invalid("packageCustomerNumber", "customer-packageCustomerNumber-hint")}
          className="mt-1 h-10 max-w-60"
        />
        <p id="customer-packageCustomerNumber-hint" className="mt-1 text-xs text-muted-foreground">
          Zo komt het voorstel bij de juiste klant in het pakket terecht.
        </p>
        <FieldError
          id="customer-packageCustomerNumber-error"
          message={errors.packageCustomerNumber}
        />
      </div>
    </section>
  );
}
