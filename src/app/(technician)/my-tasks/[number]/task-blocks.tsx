import type { ReactNode } from "react";

import { StatusBadge } from "@/components/status-badge";
import { mapsHref, type MapAddress } from "@/lib/maps";
import { telHref } from "@/lib/phone";
import { formatTaskNumber, workTypeLabel } from "@/lib/tasks/labels";
import { relativeDay } from "@/lib/tasks/my-tasks-groups";
import type { TaskStatus, WorkType } from "@/lib/tasks/types";
import { formatDate, formatHours, formatTimeOfDay } from "@/lib/time/format";
import { cn } from "@/lib/utils";

/**
 * The parts of T2 that only show data. The online page and the offline shell use the same ones,
 * so both show a task in the same way (US-40 AC-2). No links within the app here.
 */

/** A whole row that is a link (address, phone number), with a button-like label on the right. */
const ROW_LINK =
  "flex min-h-11 items-center justify-between gap-3 rounded-md py-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
const ROW_BUTTON =
  "inline-flex h-11 shrink-0 items-center rounded-md border border-slate-300 px-3 text-sm font-medium";

const CARD = "mt-3 rounded-lg border border-border bg-card p-4";

export function Block({
  id,
  title,
  children,
  className,
}: {
  id: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn(CARD, className)} aria-labelledby={id}>
      <h2 id={id} className="text-sm font-semibold text-slate-600">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Instructions and notes are written on several lines. */
export function Multiline({ text, className }: { text: string; className?: string }) {
  return <p className={cn("mt-1 whitespace-pre-line", className)}>{text}</p>;
}

/** `Vandaag, ma 23/11 om 08:00`, `Morgen, di 24/11 om 09:00` or `do 19/11 om 10:00`. */
function PlannedMoment({
  scheduledDate,
  startTime,
  now,
}: {
  scheduledDate: string;
  startTime: string;
  now: Date;
}) {
  const date = formatDate(scheduledDate, { omitCurrentYear: true, now });
  const relative = relativeDay(scheduledDate, now);
  const prefix = relative === "today" ? "Vandaag, " : relative === "tomorrow" ? "Morgen, " : "";
  return (
    <>
      {prefix}
      {date} om <strong>{formatTimeOfDay(startTime)}</strong>
    </>
  );
}

/** Status, number, customer, kind of work, planned moment and estimated duration. */
export function TaskSummary({
  status,
  number,
  customerName,
  workType,
  scheduledDate,
  startTime,
  estimatedMinutes,
  now,
}: {
  status: TaskStatus;
  number: number;
  customerName: string;
  workType: WorkType;
  scheduledDate: string;
  startTime: string;
  estimatedMinutes: number;
  now: Date;
}) {
  return (
    <>
      <div className="mt-3 flex items-center gap-2">
        <StatusBadge status={status} />
        <span className="text-sm text-slate-600">Taak {formatTaskNumber(number)}</span>
      </div>
      {/* Focusable for the offline shell, which moves the focus here after its own navigation. */}
      <h1
        data-route-focus
        tabIndex={-1}
        className="mt-2 text-2xl font-semibold tracking-tight break-words outline-none"
      >
        {customerName}
      </h1>
      <p className="mt-1 text-base font-medium">{workTypeLabel(workType)}</p>
      <p className="mt-1 text-lg">
        <PlannedMoment scheduledDate={scheduledDate} startTime={startTime} now={now} />
      </p>
      <p className="text-sm text-slate-600">Geschatte duur: {formatHours(estimatedMinutes)}</p>
    </>
  );
}

/** The address as a link to the maps app (BT-19). */
export function LocationBlock({ address }: { address: MapAddress }) {
  return (
    <Block id="heading-location" title="Locatie">
      <a href={mapsHref(address)} rel="noopener noreferrer" className={cn(ROW_LINK, "mt-1")}>
        <span className="text-base">
          {address.street}
          <br />
          {address.postalCode} {address.city}
        </span>
        <span className={ROW_BUTTON}>Open in kaarten</span>
      </a>
    </Block>
  );
}

/** The customer, with the phone number as a `tel:` link. */
export function CustomerBlock({
  name,
  phone,
  notes,
}: {
  name: string;
  phone: string | null;
  notes: string | null;
}) {
  return (
    <Block id="heading-customer" title="Klant">
      <p className="mt-1 font-medium">{name}</p>
      {phone ? (
        <a href={telHref(phone)} className={cn(ROW_LINK, "mt-1")}>
          <span>{phone}</span>
          <span className={ROW_BUTTON}>Bellen</span>
        </a>
      ) : null}
      {notes ? (
        <p className="mt-2 rounded-md bg-muted px-3 py-2 text-sm text-slate-700">
          <span className="font-medium">Opmerking:</span> {notes}
        </p>
      ) : null}
    </Block>
  );
}

export function InstructionsBlock({ text }: { text: string }) {
  return (
    <Block id="heading-instructions" title="Instructies">
      <Multiline text={text} className="text-base leading-relaxed" />
    </Block>
  );
}
