import {
  CustomerBlock,
  InstructionsBlock,
  LocationBlock,
  TaskSummary,
} from "@/app/(technician)/my-tasks/[number]/task-blocks";
import type { SnapshotTask } from "@/lib/offline/schemas";
import { formatTime } from "@/lib/time/format";

import { LIST_HASH } from "./routes";
import { PageLink } from "./shell-messages";

/** T2 out of the saved copy (design offline 5.3). Phase 1: only reading. */
export function OfflineTask({
  task,
  today,
  isConnected,
}: {
  task: SnapshotTask;
  today: Date;
  isConnected: boolean;
}) {
  return (
    <>
      <a
        href={isConnected ? "/my-tasks" : LIST_HASH}
        className="-ml-1 inline-flex min-h-11 items-center rounded-md px-1 text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        ← Mijn taken
      </a>
      {task.status === "picked_up" && task.pickedUpAt ? (
        <p className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          Opgepikt om {formatTime(task.pickedUpAt)}
        </p>
      ) : null}
      <TaskSummary {...task} now={today} />
      <LocationBlock
        address={{
          street: task.locationStreet,
          postalCode: task.locationPostalCode,
          city: task.locationCity,
        }}
      />
      <CustomerBlock
        name={task.customerName}
        phone={task.customerPhone}
        notes={task.customerNotes}
      />
      <InstructionsBlock text={task.instructions} />
      {isConnected ? (
        <PageLink href={`/my-tasks/${task.number}`}>
          Taak openen om op te pikken of af te melden
        </PageLink>
      ) : (
        <p className="mt-4 text-sm text-slate-600">
          Oppikken en afmelden kan enkel met verbinding.
        </p>
      )}
    </>
  );
}
