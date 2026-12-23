"use client";

import { FieldError, describedBy } from "@/components/field-error";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DEPOT_SETTINGS_MESSAGES } from "@/lib/planning/labels";
import type { TechnicianStartTime } from "@/lib/planning/start-times";
import { EARLIEST_DEPOT_START, LATEST_DEPOT_START } from "@/lib/tasks/limits";
import { previousStartTimeField, startTimeField } from "@/lib/validation/start-times-form";

import { saveTechnicianStartTimes } from "./actions";
import { SettingsForm } from "./settings-form";

/** The block "Startuur per technieker" of B9: one button for the whole table. */
export function StartTimesForm({ technicians }: { technicians: TechnicianStartTime[] }) {
  const version = technicians.map((t) => `${t.id}=${t.startTime ?? ""}`).join();
  return (
    <SettingsForm
      action={saveTechnicianStartTimes}
      submitLabel="Startuur bewaren"
      labelledBy="start-times-heading"
    >
      {(errors) => (
        <>
          <h2 id="start-times-heading" className="text-lg font-semibold">
            Startuur per technieker
          </h2>
          <Table key={version} className="mt-3">
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Technieker</TableHead>
                <TableHead scope="col">Standaard startuur</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {technicians.map((technician) => {
                const id = startTimeField(technician.id);
                const error = errors[technician.id];
                const unset = technician.startTime === null;
                return (
                  <TableRow key={technician.id}>
                    <th scope="row" className="p-2 text-left font-medium">
                      {technician.fullName}
                      {technician.invited ? " (uitgenodigd)" : ""}
                    </th>
                    <TableCell className="whitespace-normal">
                      <input type="hidden" name="technicianId" value={technician.id} />
                      <input
                        type="hidden"
                        name={previousStartTimeField(technician.id)}
                        value={technician.startTime ?? ""}
                      />
                      <Input
                        id={id}
                        name={id}
                        type="time"
                        step={900}
                        min={EARLIEST_DEPOT_START}
                        max={LATEST_DEPOT_START}
                        defaultValue={technician.startTime ?? ""}
                        aria-label={`Standaard startuur van ${technician.fullName}`}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={describedBy(
                          error && `${id}-error`,
                          unset && `${id}-unset`,
                        )}
                        className="h-10 w-32"
                      />
                      <FieldError id={`${id}-error`} message={error} />
                      {unset ? (
                        <p id={`${id}-unset`} className="mt-1 text-xs text-muted-foreground">
                          {DEPOT_SETTINGS_MESSAGES.startTimeNotSet}
                        </p>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <p className="mt-3 text-sm text-muted-foreground">
            Het startuur is het vroegste moment waarop de technieker op het depot vertrekt. De
            kalender waarschuwt als een rit vroeger zou moeten vertrekken. Een afwijking voor één
            dag stel je in op de kalender.
          </p>
        </>
      )}
    </SettingsForm>
  );
}
