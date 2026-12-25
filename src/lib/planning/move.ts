import "server-only";

import { and, eq, sql } from "drizzle-orm";

import type { Database } from "@/db/client";
import { profiles, tasks } from "@/db/schema";
import type { TaskChangedField } from "@/lib/audit/events";
import { assigneeProblemOf, lockAssignee, type AssigneeProblem } from "@/lib/tasks/assignee";
import { checkTransition, type TaskUser } from "@/lib/tasks/transitions";
import type { TaskStatus } from "@/lib/tasks/types";
import { taskVersion } from "@/lib/tasks/version";
import { formatTimeOfDay } from "@/lib/time/format";
import type { MoveTaskData } from "@/lib/validation/move-task";

/** Where a task stood before it was moved, for "Ongedaan maken". */
export type TaskPlace = {
  scheduledDate: string;
  startTime: string;
  assigneeId: string | null;
};

export type MovedStatus = Extract<TaskStatus, "open" | "assigned">;

/** What `moveTaskInTransaction` did, or why it refused. */
export type MoveTaskOutcome =
  | {
      kind: "moved";
      id: string;
      number: number;
      fromStatus: TaskStatus;
      status: MovedStatus;
      changedFields: TaskChangedField[];
      /** The new version of the task, for "Ongedaan maken". */
      version: string;
      previous: TaskPlace;
      /** `null` when the task has no technician any more. */
      technicianName: string | null;
    }
  /** Dropped where it already was: nothing is saved. */
  | { kind: "unchanged" }
  /** No task with this number, or somebody else changed it since the calendar was opened. */
  | { kind: "changed" }
  /** Picked up or finished (A29). `technicianName` is who has it. */
  | { kind: "locked"; status: TaskStatus; number: number; technicianName: string }
  | AssigneeProblem;

export type MoveTaskTransaction = Pick<Database, "select" | "update">;

async function nameOf(tx: Pick<Database, "select">, id: string | null): Promise<string> {
  if (!id) {
    return "";
  }
  const [profile] = await tx
    .select({ fullName: profiles.fullName })
    .from(profiles)
    .where(eq(profiles.id, id));
  return profile?.fullName ?? "";
}

/**
 * Moves a task to another day, hour or technician (design B8). Must run inside a transaction,
 * which the caller commits. The same order of locks as `updateTaskInTransaction`: the task with
 * `FOR UPDATE`, then the technician with `FOR SHARE`. The version is checked before the status,
 * so a task that was picked up meanwhile says "intussen gewijzigd" (US-19 AC-4).
 */
export async function moveTaskInTransaction(
  tx: MoveTaskTransaction,
  input: { actor: TaskUser; data: MoveTaskData },
): Promise<MoveTaskOutcome> {
  const { actor, data } = input;

  const [current] = await tx
    .select({
      id: tasks.id,
      status: tasks.status,
      assigneeId: tasks.assigneeId,
      scheduledDate: tasks.scheduledDate,
      startTime: tasks.startTime,
      versionMatches: sql<boolean>`${tasks.updatedAt} = ${data.version}::timestamptz`,
    })
    .from(tasks)
    .where(eq(tasks.number, data.number))
    .for("update");
  if (!current || !current.versionMatches) {
    return { kind: "changed" };
  }
  if (current.status !== "open" && current.status !== "assigned") {
    // A cancelled task is not on the calendar; only a forged form gets here with its version.
    if (current.status === "cancelled") {
      return { kind: "changed" };
    }
    return {
      kind: "locked",
      status: current.status,
      number: data.number,
      technicianName: await nameOf(tx, current.assigneeId),
    };
  }

  let assignee: TaskUser | null = null;
  let technicianName: string | null = null;
  let invited = false;
  if (data.assigneeId) {
    const locked = await lockAssignee(tx, data.assigneeId);
    if (!locked) {
      return { kind: "assignee-not-found" };
    }
    assignee = locked.user;
    technicianName = locked.fullName;
    invited = locked.invitePending;
  }
  const status: MovedStatus = assignee ? "assigned" : "open";
  const decision = checkTransition({
    from: current.status,
    to: status,
    action: "moveTask",
    actor,
    currentAssigneeId: current.assigneeId,
    newAssignee: assignee,
  });
  if (!decision.allowed) {
    return assigneeProblemOf(decision.reason, technicianName ?? "");
  }
  if (invited) {
    return { kind: "assignee-invited", fullName: technicianName! };
  }

  const previous: TaskPlace = {
    scheduledDate: current.scheduledDate,
    startTime: formatTimeOfDay(current.startTime),
    assigneeId: current.assigneeId,
  };
  const assigneeId = assignee?.id ?? null;
  const changes: [TaskChangedField, boolean][] = [
    ["scheduled_date", previous.scheduledDate !== data.scheduledDate],
    ["start_time", previous.startTime !== data.startTime],
    ["assignee", previous.assigneeId !== assigneeId],
  ];
  const changedFields = changes.filter(([, changed]) => changed).map(([field]) => field);
  if (changedFields.length === 0) {
    return { kind: "unchanged" };
  }

  const [updated] = await tx
    .update(tasks)
    .set({
      scheduledDate: data.scheduledDate,
      startTime: data.startTime,
      assigneeId,
      status,
      updatedBy: actor.id,
      // `updated_at` (the version) is set by the database trigger (ADR-0003), not here.
    })
    .where(
      and(
        eq(tasks.id, current.id),
        eq(tasks.status, current.status),
        sql`${tasks.updatedAt} = ${data.version}::timestamptz`,
      ),
    )
    .returning({ version: taskVersion });
  if (!updated) {
    throw new Error("moveTask: the locked task was not updated");
  }

  return {
    kind: "moved",
    id: current.id,
    number: data.number,
    fromStatus: current.status,
    status,
    changedFields,
    version: updated.version,
    previous,
    technicianName,
  };
}
