"use client";

import { useState } from "react";

import { FieldError } from "@/components/field-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { quantityLabel } from "@/lib/invoicing/labels";
import { COMPLETE_MESSAGES } from "@/lib/tasks/messages";

import { MaterialDialog } from "./material-dialog";
import {
  addMaterial,
  canStep,
  materialsField,
  ONE,
  type ChosenMaterial,
  type NewMaterial,
} from "./material-lines";

/** One chosen material with − and + and "Verwijderen". */
function MaterialRow({
  line,
  onStep,
  onRemove,
}: {
  line: ChosenMaterial;
  onStep: (change: number) => void;
  onRemove: () => void;
}) {
  const stepButton = (change: number, label: string, sign: string) => (
    <Button
      type="button"
      variant="outline"
      aria-label={`${label}: ${line.description}`}
      aria-disabled={!canStep(line.quantityHundredths, change)}
      className="size-14 shrink-0 text-2xl aria-disabled:opacity-40"
      onClick={() => {
        if (canStep(line.quantityHundredths, change)) {
          onStep(change);
        }
      }}
    >
      {sign}
    </Button>
  );
  return (
    <li className="py-3">
      <p className="font-medium break-words">
        {line.description}
        {line.priceItemId ? null : (
          <Badge variant="secondary" className="ml-2">
            {COMPLETE_MESSAGES.otherTitle}
          </Badge>
        )}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {stepButton(-ONE, COMPLETE_MESSAGES.oneLess, "−")}
        <span className="min-w-20 text-center text-lg font-semibold tabular-nums">
          {quantityLabel(line.quantityHundredths, line.unit)}
        </span>
        {stepButton(ONE, COMPLETE_MESSAGES.oneMore, "+")}
        <Button
          type="button"
          variant="link"
          aria-label={`${COMPLETE_MESSAGES.remove}: ${line.description}`}
          className="ml-auto h-11 text-destructive"
          onClick={onRemove}
        >
          {COMPLETE_MESSAGES.remove}
        </Button>
      </div>
    </li>
  );
}

/**
 * The block "Materialen" of T3 (design facturatie). The list lives in the form, so it stays when
 * the server refuses or there is no connection; it is sent as one hidden field.
 */
export function MaterialsBlock({
  lines,
  onChange,
  error,
}: {
  lines: ChosenMaterial[];
  onChange: (lines: ChosenMaterial[]) => void;
  error?: string;
}) {
  const [announcement, setAnnouncement] = useState("");

  function add(material: NewMaterial): string | null {
    const next = addMaterial(lines, material, crypto.randomUUID());
    if (typeof next === "string") {
      return next;
    }
    onChange(next);
    setAnnouncement(COMPLETE_MESSAGES.added(material.description));
    return null;
  }

  return (
    <section
      className="rounded-lg border border-border bg-card p-4"
      aria-labelledby="materials-heading"
    >
      <input type="hidden" name="materials" value={materialsField(lines)} />
      <h2 id="materials-heading" className="text-base font-semibold">
        {COMPLETE_MESSAGES.materialsTitle}{" "}
        <span className="font-normal text-muted-foreground">
          {COMPLETE_MESSAGES.materialsOptional}
        </span>
      </h2>
      <p className="text-sm text-muted-foreground">{COMPLETE_MESSAGES.materialsHelp}</p>
      {lines.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{COMPLETE_MESSAGES.materialsEmpty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {lines.map((line) => (
            <MaterialRow
              key={line.key}
              line={line}
              onStep={(change) =>
                onChange(
                  lines.map((other) =>
                    other === line
                      ? { ...other, quantityHundredths: other.quantityHundredths + change }
                      : other,
                  ),
                )
              }
              onRemove={() => onChange(lines.filter((other) => other !== line))}
            />
          ))}
        </ul>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <MaterialDialog onAdd={add} />
      <FieldError id="materials-error" message={error} />
    </section>
  );
}
