import "server-only";

import { and, asc, eq, or } from "drizzle-orm";

import { getDb, type Database } from "@/db/client";
import { customers, tasks } from "@/db/schema";
import { sessionExpiresAt } from "@/lib/auth/session-age";
import type { CurrentSession, CurrentUser } from "@/lib/auth/session";
import {
  offlineSnapshotSchema,
  type OfflineSnapshot,
  type SnapshotTask,
} from "@/lib/offline/schemas";
import { brusselsDayKey } from "@/lib/time/format";

import { taskVersion } from "./version";

/**
 * The tasks a technician keeps on his phone (A40): the own tasks planned for `today` and every
 * own task that is picked up, whatever its day. In the order of "Mijn taken". Only the columns
 * of A41 are read, and every row has `assignee_id = technicianId`.
 */
export async function querySnapshotTasks(
  db: Pick<Database, "select">,
  technicianId: string,
  today: string,
): Promise<SnapshotTask[]> {
  const rows = await db
    .select({
      number: tasks.number,
      status: tasks.status,
      customerName: customers.name,
      workType: tasks.workType,
      scheduledDate: tasks.scheduledDate,
      startTime: tasks.startTime,
      estimatedMinutes: tasks.estimatedMinutes,
      locationStreet: tasks.locationStreet,
      locationPostalCode: tasks.locationPostalCode,
      locationCity: tasks.locationCity,
      customerPhone: customers.phone,
      customerNotes: customers.notes,
      instructions: tasks.instructions,
      version: taskVersion,
      pickedUpAt: tasks.pickedUpAt,
    })
    .from(tasks)
    .innerJoin(customers, eq(customers.id, tasks.customerId))
    .where(
      and(
        eq(tasks.assigneeId, technicianId),
        or(
          eq(tasks.status, "picked_up"),
          and(eq(tasks.status, "assigned"), eq(tasks.scheduledDate, today)),
        ),
      ),
    )
    .orderBy(asc(tasks.scheduledDate), asc(tasks.startTime), asc(tasks.number));
  return rows.flatMap((row) =>
    row.status === "assigned" || row.status === "picked_up"
      ? [{ ...row, status: row.status, pickedUpAt: row.pickedUpAt?.toISOString() ?? null }]
      : [],
  );
}

/**
 * The saved copy of one technician (design offline 6.4). The caller has checked the role and
 * passes the user and session of this request; nothing from the request decides whose data it is.
 */
export async function buildOfflineSnapshot(input: {
  user: CurrentUser;
  session: CurrentSession;
  now: Date;
  companyPhone: string | undefined;
}): Promise<OfflineSnapshot> {
  const { user, session, now } = input;
  const today = brusselsDayKey(now);
  return offlineSnapshotSchema.parse({
    account: { id: user.id, name: user.fullName },
    session: {
      tag: session.id,
      startedAt: session.startedAt.toISOString(),
      expiresAt: sessionExpiresAt(session.startedAt).toISOString(),
    },
    serverTime: now.toISOString(),
    today,
    companyPhone: input.companyPhone ?? null,
    tasks: await querySnapshotTasks(getDb(), user.id, today),
    // Offline completions arrive with phase 2 (BT-O09 and later); until then none can be refused.
    rejected: [],
  });
}
