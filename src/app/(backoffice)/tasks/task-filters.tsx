import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import type { FilterTechnician } from "@/lib/tasks/overview";
import {
  DEFAULT_OVERVIEW_TAB,
  hasExtraFilters,
  taskOverviewHref,
  type TaskOverviewFilters,
} from "@/lib/validation/task-overview";

export const PERIOD_REVERSED_MESSAGE = "De einddatum ligt vóór de begindatum.";

/**
 * What the period means on a tab: afgewerkt and invoiced tasks follow the day they were
 * completed, all others the planned day (design B1, "Periode per status"). Open, Toegewezen,
 * Opgepikt and Geannuleerd only have a planned day, so they need no note.
 */
export function periodNote(tab: TaskOverviewFilters["tab"]): string | null {
  switch (tab) {
    case "completed":
    case "invoiced":
      return "Bij deze tab geldt de periode voor de dag waarop de taak is afgemeld.";
    case "active":
      return "Bij afgewerkte taken geldt de periode voor de dag waarop de taak is afgemeld, bij de andere taken voor de geplande dag.";
    case "all":
      return "Bij afgewerkte en gefactureerde taken geldt de periode voor de dag waarop de taak is afgemeld, bij de andere taken voor de geplande dag.";
    default:
      return null;
  }
}

/**
 * The filters of B1: technician and period (on the planned day). A plain GET form, so it works
 * through the URL without any script: "Filteren" opens `/tasks?technician=...&from=...`. The
 * status tab travels along as a hidden field.
 */
export function TaskFilters({
  filters,
  technicians,
  periodReversed = false,
}: {
  filters: TaskOverviewFilters;
  technicians: FilterTechnician[];
  /** The end date is before the start date: the period is not applied, and this says so. */
  periodReversed?: boolean;
}) {
  return (
    <form
      // The fields only take `defaultValue` when they are created. A new key makes React create
      // the form again when the filters change (tab, "Filters wissen", Back button), so it
      // never keeps old values.
      key={taskOverviewHref({ ...filters, page: 1 })}
      method="get"
      action="/tasks"
      aria-label="Filters"
      className="mt-4 flex flex-wrap items-end gap-3"
    >
      {filters.tab !== DEFAULT_OVERVIEW_TAB ? (
        <input type="hidden" name="status" value={filters.tab} />
      ) : null}
      <div className="grid gap-1">
        <Label htmlFor="filter-technician" className="text-xs">
          Technieker
        </Label>
        <NativeSelect
          id="filter-technician"
          name="technician"
          defaultValue={filters.technician ?? ""}
          className="h-11 w-auto md:h-10"
        >
          <option value="">Alle techniekers</option>
          {technicians.map((technician) => (
            <option key={technician.id} value={technician.id}>
              {technician.isActive ? technician.fullName : `${technician.fullName} (uitgeschakeld)`}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="filter-from" className="text-xs">
          Van
        </Label>
        <Input
          id="filter-from"
          name="from"
          type="date"
          defaultValue={filters.from ?? ""}
          className="h-11 w-auto md:h-10"
        />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="filter-to" className="text-xs">
          Tot en met
        </Label>
        <Input
          id="filter-to"
          name="to"
          type="date"
          defaultValue={filters.to ?? ""}
          aria-invalid={periodReversed || undefined}
          aria-describedby={periodReversed ? "filter-to-error" : undefined}
          className="h-11 w-auto md:h-10"
        />
        {periodReversed ? (
          <p id="filter-to-error" className="text-sm text-red-700">
            {PERIOD_REVERSED_MESSAGE}
          </p>
        ) : null}
      </div>
      <Button type="submit" variant="outline" className="h-11 px-4 md:h-10">
        Filteren
      </Button>
      {periodNote(filters.tab) ? (
        <p className="w-full text-xs text-muted-foreground">{periodNote(filters.tab)}</p>
      ) : null}
      {hasExtraFilters(filters) ? (
        <Link
          href={taskOverviewHref({ tab: filters.tab })}
          className="inline-flex h-11 items-center px-2 text-sm underline underline-offset-4 md:h-10"
        >
          Filters wissen
        </Link>
      ) : null}
    </form>
  );
}
