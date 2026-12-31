"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { COMPLETE_MESSAGES } from "@/lib/tasks/messages";
import type { MaterialChoice } from "@/lib/tasks/materials";

import type { NewMaterial } from "./material-lines";
import { MaterialQuantityStep } from "./material-quantity-step";
import { MaterialSearchStep } from "./material-search-step";
import { useMaterialSearch } from "./use-material-search";

/** `null`: searching; otherwise the chosen material, `material: null` for "Ander materiaal". */
type Chosen = { material: MaterialChoice | null } | null;

/** The full height of a phone, a centred box from a small tablet on (design facturatie T3). */
const FULL_SCREEN_ON_PHONE =
  "top-0 left-0 block h-dvh max-h-dvh max-w-none translate-x-0 translate-y-0 rounded-none p-4 sm:top-[50%] sm:left-[50%] sm:h-auto sm:max-h-[90dvh] sm:max-w-md sm:translate-x-[-50%] sm:translate-y-[-50%] sm:rounded-lg";

function title(chosen: Chosen): string {
  if (!chosen) {
    return COMPLETE_MESSAGES.dialogTitle;
  }
  return chosen.material ? COMPLETE_MESSAGES.quantityTitle : COMPLETE_MESSAGES.otherTitle;
}

/** The two steps; mounted only while the dialog is open, so it starts empty every time. */
function DialogSteps({ onAdd }: { onAdd: (material: NewMaterial) => string | null }) {
  const search = useMaterialSearch();
  const [chosen, setChosen] = useState<Chosen>(null);
  return (
    <>
      <DialogTitle className="mb-4">{title(chosen)}</DialogTitle>
      {chosen ? (
        <MaterialQuantityStep
          chosen={chosen.material}
          onAdd={onAdd}
          onBack={() => setChosen(null)}
        />
      ) : (
        <MaterialSearchStep
          search={search}
          onChoose={(material) => setChosen({ material })}
          onOther={() => setChosen({ material: null })}
        />
      )}
    </>
  );
}

/** The button "+ Materiaal toevoegen" of T3 with its dialog. */
export function MaterialDialog({ onAdd }: { onAdd: (material: NewMaterial) => string | null }) {
  const [open, setOpen] = useState(false);

  function add(material: NewMaterial): string | null {
    const refusal = onAdd(material);
    if (!refusal) {
      setOpen(false);
    }
    return refusal;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="mt-3 h-12 w-full text-base">
          {COMPLETE_MESSAGES.addMaterial}
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className={FULL_SCREEN_ON_PHONE}>
        <DialogDescription className="sr-only">{COMPLETE_MESSAGES.materialsHelp}</DialogDescription>
        <div className="flex justify-end">
          <Button type="button" variant="ghost" className="h-11" onClick={() => setOpen(false)}>
            {COMPLETE_MESSAGES.close}
          </Button>
        </div>
        <DialogSteps onAdd={add} />
      </DialogContent>
    </Dialog>
  );
}
