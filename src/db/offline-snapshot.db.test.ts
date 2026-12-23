import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";
import { querySnapshotTasks } from "@/lib/tasks/offline-snapshot";

import type { Database } from "./client";

// The selection of the saved copy of the phone (design offline 6.4, A40, A41) against the real
// database. Everything runs in a transaction that is always rolled back.
vi.mock("server-only", () => ({}));

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Start the local Supabase (`supabase start`) and set DATABASE_URL.",
  );
}

class Rollback extends Error {}

const TODAY = "2026-11-24";

let client: postgres.Sql;
let db: ReturnType<typeof drizzle<typeof schema>>;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

beforeAll(() => {
  client = postgres(url!, { max: 1, prepare: false });
  db = drizzle(client, { schema });
});

afterAll(async () => {
  await client.end();
});

async function inRolledBackTransaction(work: (tx: Tx) => Promise<void>): Promise<void> {
  await expect(
    db.transaction(async (tx) => {
      await work(tx);
      throw new Rollback();
    }),
  ).rejects.toBeInstanceOf(Rollback);
}

async function createProfile(tx: Tx, name: string, role = "technician"): Promise<string> {
  const email = `${name.toLowerCase().replaceAll(" ", ".")}@offline-snapshot-test.example`;
  const [user] = await tx.execute<{ id: string }>(
    sql`insert into auth.users (id, email) values (gen_random_uuid(), ${email}) returning id`,
  );
  await tx.execute(sql`
    insert into public.profiles (id, full_name, email, role, is_active, invite_pending)
    values (${user.id}, ${name}, ${email}, ${role}, true, false)
  `);
  return user.id;
}

type TaskSpec = {
  status: "open" | "assigned" | "picked_up" | "completed" | "invoiced" | "cancelled";
  date?: string;
  time?: string;
  assignee?: string;
};

async function seed(tx: Tx) {
  const office = await createProfile(tx, "Sofie Peeters", "backoffice");
  const kevin = await createProfile(tx, "Kevin Wouters");
  const jens = await createProfile(tx, "Jens Maes");
  const [customer] = await tx.execute<{ id: string }>(sql`
    insert into public.customers (name, phone, notes, created_by)
    values ('Snapshot-testklant', '014 11 22 33', 'Bel aan de achterdeur', ${office}) returning id
  `);

  /** A task that obeys the check constraints of its status. Returns its number. */
  async function make({ status, date = TODAY, time = "09:00", assignee }: TaskSpec) {
    const stamp = "2026-11-20T07:48:00Z";
    const pickedUp = ["picked_up", "completed", "invoiced"].includes(status);
    const [task] = await tx.execute<{ number: number }>(sql`
      insert into public.tasks (
        customer_id, location_street, location_postal_code, location_city, work_type, instructions,
        scheduled_date, start_time, estimated_minutes, assignee_id, status, picked_up_at,
        cancelled_at, cancelled_by, invoiced_at, invoiced_by, created_by, updated_by
      ) values (
        ${customer.id}, 'Straat 1', '2300', 'Turnhout', 'maintenance', ${"Onderhoud\nTweede regel"},
        ${date}, ${time}, 90, ${assignee ?? null}, ${status}, ${pickedUp ? stamp : null},
        ${status === "cancelled" ? stamp : null}, ${status === "cancelled" ? office : null},
        ${status === "invoiced" ? stamp : null}, ${status === "invoiced" ? office : null},
        ${office}, ${office}
      ) returning number
    `);
    return task.number;
  }
  return { office, kevin, jens, make };
}

const numbersFor = async (tx: Tx, technicianId: string) =>
  (await querySnapshotTasks(tx as unknown as Database, technicianId, TODAY)).map(
    (task) => task.number,
  );

describe("querySnapshotTasks", () => {
  it("keeps the tasks of today and every picked up task, in the order of Mijn taken", async () => {
    await inRolledBackTransaction(async (tx) => {
      const { kevin, make } = await seed(tx);
      const later = await make({ status: "assigned", time: "14:00", assignee: kevin });
      const early = await make({ status: "assigned", time: "08:00", assignee: kevin });
      const oldBusy = await make({ status: "picked_up", date: "2026-11-20", assignee: kevin });
      const futureBusy = await make({ status: "picked_up", date: "2026-11-26", assignee: kevin });
      // Not kept: late or future but not picked up, finished and cancelled.
      await make({ status: "assigned", date: "2026-11-23", assignee: kevin });
      await make({ status: "assigned", date: "2026-11-25", assignee: kevin });
      await make({ status: "completed", assignee: kevin });
      await make({ status: "invoiced", assignee: kevin });
      await make({ status: "cancelled", assignee: kevin });

      expect(await numbersFor(tx, kevin)).toEqual([oldBusy, early, later, futureBusy]);
    });
  });

  it("gives a technician nothing of a colleague, of an open task or of the office", async () => {
    await inRolledBackTransaction(async (tx) => {
      const { office, kevin, jens, make } = await seed(tx);
      const mine = await make({ status: "assigned", assignee: kevin });
      const theirs = await make({ status: "picked_up", assignee: jens });
      await make({ status: "open" });

      expect(await numbersFor(tx, kevin)).toEqual([mine]);
      expect(await numbersFor(tx, jens)).toEqual([theirs]);
      expect(await numbersFor(tx, office)).toEqual([]);
    });
  });

  it("returns exactly the data needed to do the work (A41)", async () => {
    await inRolledBackTransaction(async (tx) => {
      const { kevin, make } = await seed(tx);
      const number = await make({ status: "picked_up", assignee: kevin });

      const [task] = await querySnapshotTasks(tx as unknown as Database, kevin, TODAY);

      expect(task).toEqual({
        number,
        status: "picked_up",
        customerName: "Snapshot-testklant",
        workType: "maintenance",
        scheduledDate: TODAY,
        startTime: "09:00:00",
        estimatedMinutes: 90,
        locationStreet: "Straat 1",
        locationPostalCode: "2300",
        locationCity: "Turnhout",
        customerPhone: "014 11 22 33",
        customerNotes: "Bel aan de achterdeur",
        instructions: "Onderhoud\nTweede regel",
        version: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/),
        pickedUpAt: "2026-11-20T07:48:00.000Z",
      });
    });
  });
});
