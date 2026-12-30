"use client";

import { useState, type FormEvent } from "react";

import { describedBy, FieldError } from "@/components/field-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { materialUnits } from "@/lib/invoicing/constants";
import { quantitySchema } from "@/lib/invoicing/limits";
import { quantityUnitName } from "@/lib/invoicing/labels";
import { formatQuantity } from "@/lib/invoicing/money";
import { COMPLETE_MESSAGES } from "@/lib/tasks/messages";
import type { MaterialChoice } from "@/lib/tasks/materials";
import { materialDescriptionSchema, materialUnitSchema } from "@/lib/validation/materials";

import { canStep, ONE, type NewMaterial } from "./material-lines";

const QUICK_QUANTITIES = [1, 2, 3, 5] as const;

type Errors = { description?: string; unit?: string; quantity?: string };

/** What was typed as a material, or the message per wrong field. */
function readMaterial(
  chosen: MaterialChoice | null,
  form: FormData,
  quantityText: string,
): { material: NewMaterial } | { errors: Errors } {
  const quantity = quantitySchema.safeParse(quantityText);
  const errors: Errors = { quantity: quantity.error?.issues[0]?.message };
  let subject: Omit<NewMaterial, "quantityHundredths"> | null = chosen && {
    priceItemId: chosen.id,
    description: chosen.description,
    unit: chosen.unit,
  };
  if (!chosen) {
    const description = materialDescriptionSchema.safeParse(form.get("description"));
    const unit = materialUnitSchema.safeParse(form.get("unit"));
    errors.description = description.error?.issues[0]?.message;
    errors.unit = unit.error?.issues[0]?.message;
    if (description.success && unit.success) {
      subject = { priceItemId: null, description: description.data, unit: unit.data };
    }
  }
  return subject && quantity.success
    ? { material: { ...subject, quantityHundredths: quantity.data } }
    : { errors };
}

/** The fields of "Ander materiaal": what it is and in which unit. */
function FreeMaterialFields({ errors }: { errors: Errors }) {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="material-description" className="block">
          {COMPLETE_MESSAGES.descriptionLabel} <span aria-hidden="true">*</span>
        </Label>
        <Input
          id="material-description"
          name="description"
          autoComplete="off"
          autoFocus
          required
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={describedBy(
            "material-description-hint",
            errors.description && "material-description-error",
          )}
          className="mt-1 h-12"
        />
        <p id="material-description-hint" className="mt-1 text-xs text-muted-foreground">
          {COMPLETE_MESSAGES.descriptionHint}
        </p>
        <FieldError id="material-description-error" message={errors.description} />
      </div>
      <fieldset aria-describedby={describedBy(errors.unit && "material-unit-error")}>
        <legend className="text-sm font-medium">
          {COMPLETE_MESSAGES.unitLegend} <span aria-hidden="true">*</span>
        </legend>
        <div className="mt-1 grid grid-cols-3 gap-2">
          {materialUnits.map((unit) => (
            <label
              key={unit}
              className="flex h-12 items-center justify-center gap-2 rounded-md border border-input"
            >
              <input type="radio" name="unit" value={unit} className="accent-primary" />
              {quantityUnitName(unit)}
            </label>
          ))}
        </div>
        <FieldError id="material-unit-error" message={errors.unit} />
      </fieldset>
    </div>
  );
}

/**
 * Step 2 of "Materiaal toevoegen": how much, with big buttons; `chosen` is `null` for "Ander
 * materiaal". The server checks everything again.
 */
export function MaterialQuantityStep({
  chosen,
  onAdd,
  onBack,
}: {
  chosen: MaterialChoice | null;
  /** Returns why the material could not be added, or `null`. */
  onAdd: (material: NewMaterial) => string | null;
  onBack: () => void;
}) {
  const [quantity, setQuantity] = useState("1");
  const [errors, setErrors] = useState<Errors>({});

  function step(change: number) {
    const current = quantitySchema.safeParse(quantity);
    const next = current.success ? current.data + change : ONE;
    if (!current.success || canStep(current.data, change)) {
      setQuantity(formatQuantity(next));
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The dialog is outside the form of T3 in the page, but React bubbles the event to it.
    event.stopPropagation();
    const read = readMaterial(chosen, new FormData(event.currentTarget), quantity);
    if ("errors" in read) {
      setErrors(read.errors);
      return;
    }
    const refusal = onAdd(read.material);
    setErrors(refusal ? { quantity: refusal } : {});
  }

  return (
    <form onSubmit={submit} noValidate autoComplete="off">
      {chosen ? (
        <p className="text-lg font-semibold break-words">{chosen.description}</p>
      ) : (
        <FreeMaterialFields errors={errors} />
      )}
      <Label htmlFor="material-quantity" className="mt-4 block">
        {COMPLETE_MESSAGES.quantityLabel}
        {chosen ? ` (${quantityUnitName(chosen.unit)})` : ""}
      </Label>
      <div className="mt-1 flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          aria-label={COMPLETE_MESSAGES.oneLess}
          className="size-14 shrink-0 text-2xl"
          onClick={() => step(-ONE)}
        >
          −
        </Button>
        <Input
          id="material-quantity"
          inputMode="decimal"
          autoFocus={chosen !== null}
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          aria-invalid={errors.quantity ? true : undefined}
          aria-describedby={describedBy(
            "material-quantity-hint",
            errors.quantity && "material-quantity-error",
          )}
          className="h-14 text-center text-2xl font-semibold tabular-nums md:text-2xl"
        />
        <Button
          type="button"
          variant="outline"
          aria-label={COMPLETE_MESSAGES.oneMore}
          className="size-14 shrink-0 text-2xl"
          onClick={() => step(ONE)}
        >
          +
        </Button>
      </div>
      <div
        className="mt-3 grid grid-cols-4 gap-2"
        role="group"
        aria-label={COMPLETE_MESSAGES.quickQuantity}
      >
        {QUICK_QUANTITIES.map((quick) => (
          <Button
            key={quick}
            type="button"
            variant="outline"
            aria-pressed={quantity === String(quick)}
            className="h-11 aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary"
            onClick={() => setQuantity(String(quick))}
          >
            {quick}
          </Button>
        ))}
      </div>
      <p id="material-quantity-hint" className="mt-1 text-xs text-muted-foreground">
        {COMPLETE_MESSAGES.decimalHint}
      </p>
      <FieldError id="material-quantity-error" message={errors.quantity} />
      <div className="mt-6 space-y-2">
        <Button type="submit" className="h-12 w-full text-base font-semibold">
          {COMPLETE_MESSAGES.confirmAdd}
        </Button>
        <Button type="button" variant="ghost" className="h-12 w-full text-base" onClick={onBack}>
          {COMPLETE_MESSAGES.chooseAnother}
        </Button>
      </div>
    </form>
  );
}
