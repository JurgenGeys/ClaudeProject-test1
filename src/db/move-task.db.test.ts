import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";

vi.mock("server-only", () => ({}));

import { moveTaskInTransaction } from "@/lib/planning/move";
import { taskVersion } from "@/lib/tasks/version";
import type { MoveTaskData } from "@/lib/validation/move-task";

// Moving a task on the calendar against the real database: the version check and the locks. Two
// connections have to see each other's data, so it is committed and removed again afterwards.
const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Start the local Supabase (`supabase start`) and set DATABASE_URL.",
  );
}

type Db = ReturnType<typeof drizzle<typeof schema>>;
const clients: postgres.Sql[] = [];
function connect(): Db {
  const client = postgres(url!, { max: 1, prepare: false });
  clients.push(client);
  return drizzle(client, { schema });
}

const emailSuffix = "@move-task-test.example";
let db: Db;

async function createProfile(role: "backoffice" | "technician", active = true): Promise<string> {
  const [user] = await db.execute<{ id: string }>(
    sql`insert into auth.users (id, email)
        values (gen_random_uuid(), gen_random_uuid() || ${emailSuffix}) returning id`,
  );
  await db.execute(sql`
    insert into public.profiles (id, full_name, email, role, is_active, deactivated_at)
    values (${user!.id}, 'Testgebruiker', ${`${user!.id}${emailSuffix}`}, ${role}, ${active},
      ${active ? null : sql`now()`})
  `);
  return user!.id;
}

async function removeTestData() {
  const like = `%${emailSuffix}`;
  const ours = sql`(select id from public.profiles where email like ${like})`;
  await db.execute(sql`delete from public.tasks where created_by in ${ours}`);
  await db.execute(sql`delete from public.customers where created_by in ${ours}`);
  await db.execute(sql`delete from public.profiles where email like ${like}`);
  await db.execute(sql`delete from auth.users where email like ${like}`);
}

beforeAll(async () => {
  db = connect();
  await removeTestData();
});
afterAll(async () => {
  await removeTestData();
  await Promise.all(clients.map((client) => client.end()));
});

async function setUp(
  status: "open" | "assigned" | "picked_up" | "completed" | "invoiced" = "assigned",
) {
  const office = await createProfile("backoffice");
  const kevin = await createProfile("technician");
  const sarah = await createProfile("technician");
  const [customer] = await db
    .insert(schema.customers)
    .values({ name: "Sleepklant", createdBy: office })
    .returning({ id: schema.customers.id });
  const [task] = await db
    .insert(schema.tasks)
    .values({
      customerId: customer!.id,
      locationStreet: "Teststraat 1",
      locationPostalCode: "2440",
      locationCity: "Geel",
      workType: "repair",
      instructions: "Test",
      scheduledDate: "2090-03-06",
      startTime: "10:00",
      status,
      assigneeId: status === "open" ? null : kevin,
      pickedUpAt: status === "open" || status === "assigned" ? null : new Date(),
      invoicedAt: status === "invoiced" ? new Date() : null,
      invoicedBy: status === "invoiced" ? office : null,
      createdBy: office,
      updatedBy: office,
    })
    .returning({ number: schema.tasks.number, version: taskVersion });
  const actor = { id: office, role: "backoffice" as const, isActive: true };
  const data: MoveTaskData = {
    number: task!.number,
    version: task!.version,
    scheduledDate: "2090-03-07",
    startTime: "14:15",
    assigneeId: sarah,
    source: "calendar",
  };
  return { actor, data, kevin, sarah };
}

const read = async (number: number) => {
  const [task] = await db.select().from(schema.tasks).where(eq(schema.tasks.number, number));
  return task!;
};

const move = (
  on: Db,
  actor: Parameters<typeof moveTaskInTransaction>[1]["actor"],
  data: MoveTaskData,
) => on.transaction((tx) => moveTaskInTransaction(tx, { actor, data }));

describe("moveTaskInTransaction", () => {
  it("US-20 AC-1: moves day, hour and technician, and can be undone", async () => {
    const { actor, data, kevin, sarah } = await setUp();
    const outcome = await move(db, actor, data);
    expect(outcome).toMatchObject({
      kind: "moved",
      changedFields: ["scheduled_date", "start_time", "assignee"],
      previous: { scheduledDate: "2090-03-06", startTime: "10:00", assigneeId: kevin },
    });
    expect(await read(data.number)).toMatchObject({
      assigneeId: sarah,
      scheduledDate: "2090-03-07",
      status: "assigned",
      updatedBy: actor.id,
    });
    if (outcome.kind !== "moved") {
      return;
    }
    await move(db, actor, {
      ...data,
      ...outcome.previous,
      version: outcome.version,
      source: "undo",
    });
    expect(await read(data.number)).toMatchObject({
      assigneeId: kevin,
      scheduledDate: "2090-03-06",
    });
  });

  it("US-17 AC-2: gives an open task a technician and the status Toegewezen", async () => {
    const { actor, data, sarah } = await setUp("open");
    expect(await move(db, actor, data)).toMatchObject({ kind: "moved", status: "assigned" });
    expect(await read(data.number)).toMatchObject({ assigneeId: sarah, status: "assigned" });
  });

  it("US-19 AC-4: of two moves at the same moment only one is saved", async () => {
    const { actor, data } = await setUp();
    const outcomes = await Promise.all([
      move(connect(), actor, data),
      move(connect(), actor, { ...data, startTime: "16:00" }),
    ]);
    expect(outcomes.map(({ kind }) => kind).sort()).toEqual(["changed", "moved"]);
  });

  it("US-19 AC-3, US-04 AC-4: does not move a picked up task", async () => {
    const { actor, data } = await setUp("picked_up");
    expect(await move(db, actor, data)).toMatchObject({ kind: "locked", status: "picked_up" });
    expect(await read(data.number)).toMatchObject({ scheduledDate: "2090-03-06" });
  });

  it.each(["completed", "invoiced"] as const)(
    "US-19 AC-3: does not move a %s task",
    async (status) => {
      const { actor, data } = await setUp(status);
      const before = await read(data.number);
      expect(await move(db, actor, data)).toMatchObject({ kind: "locked", status });
      expect(await read(data.number)).toEqual(before);
    },
  );

  it("US-20 AC-2: does not give a task to a switched-off technician", async () => {
    const { actor, data, kevin } = await setUp();
    const gone = await createProfile("technician", false);
    expect(await move(db, actor, { ...data, assigneeId: gone })).toMatchObject({
      kind: "assignee-inactive",
    });
    expect(await read(data.number)).toMatchObject({ assigneeId: kevin });
  });
});
