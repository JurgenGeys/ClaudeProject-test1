"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { quantityUnitName } from "@/lib/invoicing/labels";
import { COMPLETE_MESSAGES } from "@/lib/tasks/messages";
import type { MaterialChoice } from "@/lib/tasks/materials";

import type { useMaterialSearch } from "./use-material-search";

/** Step 1 of "Materiaal toevoegen": search the list, or choose "Ander materiaal". */
export function MaterialSearchStep({
  search,
  onChoose,
  onOther,
}: {
  search: ReturnType<typeof useMaterialSearch>;
  onChoose: (material: MaterialChoice) => void;
  onOther: () => void;
}) {
  return (
    <div>
      <Label htmlFor="material-search" className="block">
        {COMPLETE_MESSAGES.searchLabel}
      </Label>
      <Input
        id="material-search"
        type="search"
        inputMode="search"
        autoComplete="off"
        autoFocus
        value={search.term}
        onChange={(event) => search.change(event.target.value)}
        placeholder={COMPLETE_MESSAGES.searchPlaceholder}
        aria-describedby="material-search-hint"
        className="mt-1 h-12"
      />
      <p id="material-search-hint" className="mt-2 text-sm text-muted-foreground">
        {COMPLETE_MESSAGES.searchHint}
      </p>
      <p role="status" className="mt-2 text-sm text-muted-foreground">
        {search.status}
      </p>
      <ul className="divide-y divide-border">
        {search.materials.map((material) => (
          <li key={material.id}>
            <button
              type="button"
              className="flex min-h-12 w-full items-center justify-between gap-3 rounded-md py-3 text-left outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
              onClick={() => onChoose(material)}
            >
              <span className="min-w-0 font-medium break-words">{material.description}</span>
              <span className="shrink-0 text-sm text-muted-foreground">
                per {quantityUnitName(material.unit)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {/* Always there, so a screen reader hears the sentence when it appears. */}
      <p role="status" className="mt-2 text-sm text-muted-foreground">
        {search.hasMore ? COMPLETE_MESSAGES.moreResults : ""}
      </p>
      <Button
        type="button"
        variant="link"
        className="mt-4 h-auto min-h-11 px-0 text-base whitespace-normal"
        onClick={onOther}
      >
        {COMPLETE_MESSAGES.other}
      </Button>
    </div>
  );
}
