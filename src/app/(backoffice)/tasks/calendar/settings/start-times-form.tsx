"use client";

import Link from "next/link";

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
import { shortDay } from "@/lib/planning/block-text";
import { DAY_START_MESSAGES, DEPOT_SETTINGS_MESSAGES } from "@/lib/planning/labels";
import type { TechnicianStartTimes } from "@/lib/planning/start-times";
import { EARLIEST_DEPOT_START, LATEST_DEPOT_START } from "@/lib/tasks/limits";
import { calendarHref } from "@/lib/validation/calendar";
import { previousStartTimeField, startTimeField } from "@/lib/validation/start-times-form";

import { saveTechnicianStartTimes } from "./actions";
import { SettingsForm } from "./settings-form";

/** The days with another start time, each with a link to that day on the calendar. */
function Deviations({ technician }: { technician: TechnicianStartTimes }) {
  if (technician.deviations.length === 0) {
    return <span className="text-muted-foreground">{DAY_START_MESSAGES.noDeviations}</span>;
  }
  return (
    <ul>
      {technician.deviations.map(({ day, startTime }) => (
        <li key={day}>
          <Link
            href={calendarHref({ date: day, technician: technician.id })}
            className="inline-flex min-h-6 items-center underline underline-offset-4"
          >
            {shortDay(day)}: {startTime}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The block "Startuur per technieker" of B9: one button for the whole table. */
export function StartTimesForm({ technicians }: { technicians: TechnicianStartTimes[] }) {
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
                <TableHead scope="col">{DAY_START_MESSAGES.deviations}</TableHead>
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
                    <TableCell>
                      <Deviations technician={technician} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <p className="mt-3 text-sm text-muted-foreground">
            Het startuur is het vroegste moment waarop de technieker op het depot vertrekt. De
            kalender waarschuwt als een rit vroeger zou moeten vertrekken. Een afwijking voor één
            dag stel je in op de kalender, met een klik op &quot;startuur depot&quot;.
          </p>
        </>
      )}
    </SettingsForm>
  );
}
