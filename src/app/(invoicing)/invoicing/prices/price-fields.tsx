"use client";

import type { ComponentProps, ReactNode } from "react";

import { describedBy, FieldError } from "@/components/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  ARTICLE_CODE_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  type Unit,
} from "@/lib/invoicing/constants";
import { UNIT_LABELS } from "@/lib/invoicing/labels";
import type { PriceFieldErrors } from "@/lib/validation/price-list";

const MATERIAL_UNITS: Unit[] = ["piece", "meter", "kilogram"];

function Required() {
  return (
    <span aria-hidden="true" className="text-destructive">
      *
    </span>
  );
}

function TextField({
  id,
  label,
  required,
  error,
  ...input
}: ComponentProps<typeof Input> & {
  id: string;
  label: ReactNode;
  required?: boolean;
  error?: string;
}) {
  return (
    <div>
      <Label htmlFor={id} className="block">
        {label} {required ? <Required /> : null}
      </Label>
      <Input
        id={id}
        autoComplete="off"
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(error && `${id}-error`)}
        {...input}
        className="mt-1 h-11 md:h-10"
      />
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

/** "Verkoopprijs" or "Nieuw uurtarief" with the prefilled "Geldig vanaf". */
export function PriceFields({
  label,
  defaultValidFrom,
  errors,
}: {
  label: string;
  defaultValidFrom: string;
  errors: PriceFieldErrors;
}) {
  return (
    <>
      <TextField
        id="price-amount"
        name="price"
        label={`${label} (€, excl. btw)`}
        inputMode="decimal"
        required
        error={errors.price}
      />
      <TextField
        id="price-valid-from"
        name="validFrom"
        type="date"
        label="Geldig vanaf"
        defaultValue={defaultValidFrom}
        required
        error={errors.validFrom}
      />
    </>
  );
}

export function DescriptionField({ value, error }: { value?: string; error?: string }) {
  return (
    <TextField
      id="material-description"
      name="description"
      label="Omschrijving"
      defaultValue={value}
      maxLength={DESCRIPTION_MAX_LENGTH}
      required
      error={error}
    />
  );
}

export function ArticleCodeField({ value, error }: { value?: string | null; error?: string }) {
  return (
    <TextField
      id="price-article-code"
      name="articleCode"
      label="Artikelcode in het boekhoudpakket (niet verplicht)"
      defaultValue={value ?? ""}
      maxLength={ARTICLE_CODE_MAX_LENGTH}
      error={error}
    />
  );
}

export function UnitField({ error }: { error?: string }) {
  return (
    <div>
      <p id="material-unit-label" className="text-sm font-medium">
        Eenheid <Required />
      </p>
      <RadioGroup
        name="unit"
        aria-labelledby="material-unit-label"
        aria-required="true"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(error && "material-unit-error")}
        className="mt-1 flex flex-wrap gap-4"
      >
        {MATERIAL_UNITS.map((unit) => (
          <div key={unit} className="flex min-h-11 items-center gap-2 md:min-h-8">
            <RadioGroupItem value={unit} id={`material-unit-${unit}`} />
            <Label htmlFor={`material-unit-${unit}`}>{UNIT_LABELS[unit]}</Label>
          </div>
        ))}
      </RadioGroup>
      <FieldError id="material-unit-error" message={error} />
    </div>
  );
}
