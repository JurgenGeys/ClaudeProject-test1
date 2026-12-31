import Link from "next/link";
import type { ReactNode } from "react";

import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { quantityLabel } from "@/lib/invoicing/labels";
import type { TaskDetail } from "@/lib/tasks/detail";
import { formatTaskNumber } from "@/lib/tasks/labels";
import type { TaskMaterialLine } from "@/lib/tasks/materials";
import { COMPLETE_MESSAGES } from "@/lib/tasks/messages";
import { formatMoment } from "@/lib/tasks/timeline";
import { formatHours, formatTime } from "@/lib/time/format";
import { myTasksHref } from "@/lib/validation/my-tasks";

import { CallOffice } from "./call-office";
import { CompleteBar } from "./complete-bar";
import {
  CANCELLED_HEADING_ID,
  PICKED_UP_NOTICE_ID,
  PickUpAlert,
  PickUpBar,
  PickUpTask,
} from "./pick-up-task";
import {
  Block,
  CustomerBlock,
  InstructionsBlock,
  LocationBlock,
  Multiline,
  TaskSummary,
} from "./task-blocks";

/** A big, plain link of at least 44 px, like the buttons of the design. */
function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="-ml-1 inline-flex min-h-11 items-center rounded-md px-1 text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {children}
    </Link>
  );
}

/**
 * T2 for a task that is cancelled meanwhile (design T2, "Foutmeldingen"): only the message,
 * no details of a task that does not need doing any more.
 */
function CancelledTask({ task }: { task: TaskDetail }) {
  return (
    <>
      <BackLink href={myTasksHref("todo")}>← Mijn taken</BackLink>
      <div className="mt-2 flex items-center gap-2">
        <StatusBadge status="cancelled" />
        <span className="text-sm text-slate-600">Taak {formatTaskNumber(task.number)}</span>
      </div>
      {/* A plain section, not an alert: this is the page itself on load, not a change to announce. */}
      <section
        aria-labelledby={CANCELLED_HEADING_ID}
        className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
      >
        <h1 id={CANCELLED_HEADING_ID} tabIndex={-1} className="font-medium outline-none">
          Deze taak is geannuleerd door kantoor.
        </h1>
        <p className="mt-1">Je hoeft niets meer te doen.</p>
        <Button asChild variant="outline" className="mt-3 h-11 bg-white px-4">
          <Link href={myTasksHref("todo")}>Terug naar mijn taken</Link>
        </Button>
      </section>
    </>
  );
}

/** What the technician reported as used: read only, never a price. */
function ReportedMaterials({ materials }: { materials: TaskMaterialLine[] }) {
  return (
    <>
      <h3 className="mt-3 text-sm font-semibold">{COMPLETE_MESSAGES.materialsTitle}</h3>
      {materials.length ? (
        <ul className="mt-1 divide-y divide-border text-sm">
          {materials.map((line) => (
            <li key={line.id} className="flex justify-between gap-3 py-2">
              <span className="min-w-0 break-words">{line.description}</span>
              <span className="shrink-0 tabular-nums">
                {quantityLabel(line.quantityHundredths, line.unit)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm italic">{COMPLETE_MESSAGES.noMaterials}</p>
      )}
    </>
  );
}

/**
 * T2 (design chapter 3): what the technician needs to do the task. A Toegewezen task has the
 * button Oppikken with its confirmation (BT-12); an Opgepikt task has the button Afmelden, a link to T3 (BT-13).
 * The address is a link to the maps app and the phone number a `tel:` link with the button Bellen (BT-19).
 * A finished task (Afgewerkt or Gefactureerd, both "Afgewerkt" here) shows the technician's
 * own report, with the hours and materials he filled in. A cancelled task shows only that message.
 */
export function MyTaskView({
  task,
  now,
  officePhone,
  materials = [],
}: {
  task: TaskDetail;
  now: Date;
  /** The materials of his completion, for a finished task. */
  materials?: TaskMaterialLine[];
  /** Phone number of the office (`COMPANY_PHONE`); without it the sentences about calling are left out. */
  officePhone?: string;
}) {
  if (task.status === "cancelled") {
    return <CancelledTask task={task} />;
  }
  const finished = task.status === "completed" || task.status === "invoiced";
  const status = finished ? "completed" : task.status;
  const completion = finished ? task.completion : null;
  const canPickUp = task.status === "assigned";
  const address = {
    street: task.locationStreet,
    postalCode: task.locationPostalCode,
    city: task.locationCity,
  };

  const content = (
    <>
      <BackLink href={myTasksHref(finished ? "done" : "todo")}>
        {finished ? "← Afgewerkt" : "← Mijn taken"}
      </BackLink>
      {canPickUp ? <PickUpAlert officePhone={officePhone} /> : null}

      {task.status === "picked_up" && task.pickedUpAt ? (
        <div
          id={PICKED_UP_NOTICE_ID}
          tabIndex={-1}
          role="status"
          className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <p className="font-medium">Opgepikt om {formatTime(task.pickedUpAt)}</p>
          <p>Kantoor ziet dat je onderweg of bezig bent. {COMPLETE_MESSAGES.pickedUpNoticeHint}</p>
        </div>
      ) : null}

      <TaskSummary
        status={status}
        number={task.number}
        customerName={task.customer.name}
        workType={task.workType}
        scheduledDate={task.scheduledDate}
        startTime={task.startTime}
        estimatedMinutes={task.estimatedMinutes}
        now={now}
      />

      {completion ? (
        <Block
          id="heading-completion"
          title="Jouw afmelding"
          className="border-green-200 bg-green-50"
        >
          <dl className="mt-2 grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-slate-700">Gewerkte uren</dt>
            <dd className="text-right text-lg font-semibold">
              {formatHours(completion.workedMinutes)}
            </dd>
            {task.pickedUpAt ? (
              <>
                <dt className="text-slate-700">Opgepikt</dt>
                <dd className="text-right">{formatMoment(task.pickedUpAt, now)}</dd>
              </>
            ) : null}
            <dt className="text-slate-700">Afgemeld</dt>
            <dd className="text-right">{formatMoment(completion.completedAt, now)}</dd>
          </dl>
          <ReportedMaterials materials={materials} />
          <h3 className="mt-3 text-sm font-semibold text-green-900">Notities</h3>
          {completion.notes ? (
            <Multiline text={completion.notes} className="text-sm" />
          ) : (
            <p className="mt-1 text-sm text-slate-700 italic">Geen notities.</p>
          )}
          <p className="mt-3 text-xs text-slate-700">
            Een afgemelde taak kan je niet meer wijzigen.
            {officePhone ? (
              <>
                {" "}
                Klopt er iets niet? <CallOffice phone={officePhone} />
              </>
            ) : null}
          </p>
        </Block>
      ) : null}

      <LocationBlock address={address} />

      {finished ? null : (
        <CustomerBlock
          name={task.customer.name}
          phone={task.customer.phone}
          notes={task.customer.notes}
        />
      )}

      <InstructionsBlock text={task.instructions} />

      {task.status === "picked_up" && officePhone ? (
        <p className="mt-4 text-sm text-slate-600">
          Kan je de taak niet uitvoeren, bv. omdat de klant niet thuis is?{" "}
          <CallOffice phone={officePhone} /> Kantoor zet de taak dan terug.
        </p>
      ) : null}
      {task.status === "picked_up" ? <CompleteBar taskNumber={task.number} /> : null}
      {canPickUp ? (
        <PickUpBar
          taskNumber={task.number}
          version={task.version}
          customerName={task.customer.name}
        />
      ) : null}
    </>
  );

  return canPickUp ? <PickUpTask>{content}</PickUpTask> : content;
}
