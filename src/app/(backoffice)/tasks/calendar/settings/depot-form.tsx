"use client";

import { FieldError, describedBy } from "@/components/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DepotSettings } from "@/lib/planning/depot";
import type { DepotFormField } from "@/lib/validation/depot-form";

import { saveDepot } from "./actions";
import { SettingsForm } from "./settings-form";

const FIELDS: {
  name: DepotFormField;
  label: string;
  className: string;
  inputMode?: "numeric";
  maxLength?: number;
}[] = [
  { name: "street", label: "Straat en nummer", className: "sm:col-span-3" },
  { name: "postalCode", label: "Postcode", className: "", inputMode: "numeric", maxLength: 4 },
  { name: "city", label: "Gemeente", className: "sm:col-span-2" },
];

/** The block "Depot" of B9. Without a depot the fields are empty. */
export function DepotForm({ depot }: { depot: DepotSettings | null }) {
  return (
    <SettingsForm action={saveDepot} submitLabel="Depot bewaren" labelledBy="depot-heading">
      {(errors) => (
        <>
          <h2 id="depot-heading" className="text-lg font-semibold">
            Depot
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Hier vertrekken de techniekers &apos;s morgens en komen ze &apos;s avonds terug.
          </p>
          <div
            key={depot?.version ?? "new"}
            className="mt-3 grid gap-4 sm:grid-cols-[1fr_8rem_1fr]"
          >
            <input type="hidden" name="version" value={depot?.version ?? ""} />
            {FIELDS.map((field) => {
              const id = `depot-${field.name}`;
              const error = errors[field.name];
              return (
                <div key={field.name} className={field.className}>
                  <Label htmlFor={id} className="block">
                    {field.label}{" "}
                    <span aria-hidden="true" className="text-red-700">
                      *
                    </span>
                  </Label>
                  <Input
                    id={id}
                    name={field.name}
                    defaultValue={depot?.[field.name] ?? ""}
                    inputMode={field.inputMode}
                    maxLength={field.maxLength}
                    aria-required="true"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedBy(error && `${id}-error`)}
                    className="mt-1 h-10"
                  />
                  <FieldError id={`${id}-error`} message={error} />
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Is dit ook een thuisadres? Dan geldt het als persoonsgegeven; het wordt enkel gebruikt
            om rijtijden te berekenen.
          </p>
        </>
      )}
    </SettingsForm>
  );
}
