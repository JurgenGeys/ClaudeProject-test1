import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";
import { completeTaskInTransaction } from "@/lib/tasks/complete";
import { queryTaskDetail } from "@/lib/tasks/detail";
import { queryMaterialsForCompletion, queryTaskMaterials } from "@/lib/tasks/materials";
import type { MaterialInput } from "@/lib/validation/materials";

// The materials of "Taak afmelden" (BT-F05) against the real database. Every test runs in a
// transaction that is rolled back.
vi.mock("server-only", () => ({}));

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Start the local Supabase (`supabase start`) and set DATABASE_URL.",
  );
}

class Rollback extends Error {}

type Db = ReturnType<typeof drizzle<typeof schema>>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

let client: postgres.Sql;
let db: Db;
beforeAll(() => {
  client = postgres(url!, { max: 1, prepare: false });
  db = drizzle(client, { schema });
});
afterAll(() => client.end());

async function inRolledBackTransaction(work: (tx: Tx) => Promise<void>): Promise<void> {
  await expect(
    db.transaction(async (tx) => {
      await work(tx);
      throw new Rollback();
    }),
  ).rejects.toBeInstanceOf(Rollback);
}

async function createProfile(tx: Tx, name: string, role = "technician"): Promise<string> {
  const email = `${name.toLowerCase()}@materials-test.example`;
  const [user] = await tx.execute<{ id: string }>(
    sql`insert into auth.users (id, email) values (gen_random_uuid(), ${email}) returning id`,
  );
  await tx.execute(sql`
    insert into public.profiles (id, full_name, email, role, is_active, invite_pending)
    values (${user!.id}, ${name}, ${email}, ${role}, true, false)`);
  return user!.id;
}

async function createItem(tx: Tx, office: string, description: string, isActive = true) {
  const [item] = await tx
    .insert(schema.priceItems)
    .values({ kind: "material", description, unit: "meter", isActive, createdBy: office })
    .returning({ id: schema.priceItems.id });
  return item!.id;
}

/** An office, two technicians and a task that Kevin picked up. */
async function setUp(tx: Tx) {
  const office = await createProfile(tx, "Sofie", "backoffice");
  const kevin = await createProfile(tx, "Kevin");
  const jens = await createProfile(tx, "Jens");
  const [customer] = await tx.execute<{ id: string }>(sql`
    insert into public.customers (name, created_by) values ('Materiaal-testklant', ${office})
    returning id`);
  const [task] = await tx.execute<{ id: string; number: number }>(sql`
    insert into public.tasks (customer_id, location_street, location_postal_code, location_city,
      work_type, instructions, scheduled_date, start_time, assignee_id, status, picked_up_at,
      created_by, updated_by)
    values (${customer!.id}, 'Straat 1', '2300', 'Turnhout', 'maintenance', 'Onderhoud',
      '2030-03-15', '09:00', ${kevin}, 'picked_up', now(), ${office}, ${office})
    returning id, number`);
  const detail = await queryTaskDetail(tx, task!.number);
  return { office, kevin, jens, id: task!.id, number: task!.number, version: detail!.version };
}

type World = Awaited<ReturnType<typeof setUp>>;

const complete = (tx: Tx, world: World, materials: MaterialInput[], actor = world.kevin) =>
  completeTaskInTransaction(tx, {
    actor: { id: actor, role: "technician", isActive: true },
    number: world.number,
    version: world.version,
    workedMinutes: 90,
    notes: null,
    materials,
  });

const savedRows = (tx: Tx, taskId: string) =>
  tx.select().from(schema.taskMaterials).where(eq(schema.taskMaterials.taskId, taskId));

const bend: MaterialInput = { description: "Bocht", unit: "piece", quantityHundredths: 200 };

describe("completeTaskInTransaction: materials", () => {
  it("US-60 AC-1, AC-7: saves list and free lines, and reads them back in order", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const pipe = await createItem(tx, world.office, "Leiding");
      const outcome = await complete(tx, world, [
        { priceItemId: pipe, quantityHundredths: 150 },
        bend,
      ]);
      expect(outcome.kind).toBe("completed");
      const read = await queryTaskMaterials(tx, world.number, world.kevin);
      expect(
        read.map(({ description, unit, quantityHundredths }) => [
          description,
          unit,
          quantityHundredths,
        ]),
      ).toEqual([
        ["Leiding", "meter", 150],
        ["Bocht", "piece", 200],
      ]);
      expect((await savedRows(tx, world.id)).map((row) => row.source)).toEqual([
        "technician",
        "technician",
      ]);
      // A colleague reads nothing of this task (US-60 AC-5).
      expect(await queryTaskMaterials(tx, world.number, world.jens)).toEqual([]);
    });
  });

  it("US-60 AC-3: completes without materials", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      expect((await complete(tx, world, [])).kind).toBe("completed");
      expect(await savedRows(tx, world.id)).toEqual([]);
    });
  });

  it("US-60 AC-1: refuses a switched-off material and writes nothing", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const off = await createItem(tx, world.office, "Oude pomp", false);
      expect(
        await complete(tx, world, [bend, { priceItemId: off, quantityHundredths: 100 }]),
      ).toEqual({ kind: "material-unavailable", description: "Oude pomp" });
      expect(await savedRows(tx, world.id)).toEqual([]);
      const [task] = await tx.select().from(schema.tasks).where(eq(schema.tasks.id, world.id));
      expect(task!.status).toBe("picked_up");
    });
  });

  it("refuses the hourly rate and an id that does not exist", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const [rate] = await tx
        .select({ id: schema.priceItems.id })
        .from(schema.priceItems)
        .where(eq(schema.priceItems.kind, "labour"));
      for (const priceItemId of [rate!.id, "00000000-0000-4000-8000-000000000000"]) {
        expect(await complete(tx, world, [{ priceItemId, quantityHundredths: 100 }])).toEqual({
          kind: "unknown-material",
        });
      }
    });
  });

  it("writes nothing for the task of a colleague", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      expect((await complete(tx, world, [bend], world.jens)).kind).toBe("not-assigned");
      expect(await savedRows(tx, world.id)).toEqual([]);
    });
  });

  it("is silent about the same report twice, and not about other materials", async () => {
    await inRolledBackTransaction(async (tx) => {
      const world = await setUp(tx);
      const pipe = await createItem(tx, world.office, "Leiding");
      const lines: MaterialInput[] = [{ priceItemId: pipe, quantityHundredths: 150 }, bend];
      await complete(tx, world, lines);
      expect((await complete(tx, world, [...lines].reverse())).kind).toBe("already-completed");
      for (const other of [[], [bend], [...lines, bend]]) {
        expect((await complete(tx, world, other)).kind).toBe("changed");
      }
      expect(await savedRows(tx, world.id)).toHaveLength(2);
    });
  });
});

describe("queryMaterialsForCompletion", () => {
  it("US-60 AC-5, AC-6: finds active materials by a few letters, without any price", async () => {
    await inRolledBackTransaction(async (tx) => {
      const office = await createProfile(tx, "Sofie", "backoffice");
      const id = await createItem(tx, office, "Qxzfilter 100%");
      await createItem(tx, office, "Qxzfilter oud", false);
      expect(await queryMaterialsForCompletion(tx, "xzFIL")).toEqual([
        { id, description: "Qxzfilter 100%", unit: "meter" },
      ]);
      // `%` is a letter, not a wildcard; one letter does not search.
      expect(await queryMaterialsForCompletion(tx, "0%")).toHaveLength(1);
      expect(await queryMaterialsForCompletion(tx, "%%")).toEqual([]);
      expect(await queryMaterialsForCompletion(tx, "q")).toEqual([]);
    });
  });
});
