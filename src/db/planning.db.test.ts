import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import * as schema from "@/db/schema";

// The data model of the depot and the start times (BT-K02) against the real database: the check
// constraints, the keys and the version trigger of the depot. Everything is rolled back.
const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Start the local Supabase (`supabase start`) and set DATABASE_URL.",
  );
}

class Rollback extends Error {}

const client = postgres(url, { max: 1, prepare: false });
const db = drizzle(client, { schema });
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

let tx: Tx;
let rollBack: () => void;
let transaction: Promise<void>;

beforeAll(async () => {
  await new Promise<void>((ready) => {
    transaction = db.transaction(async (open) => {
      tx = open;
      ready();
      await new Promise<void>((_, reject) => {
        rollBack = () => reject(new Rollback());
      });
    });
  });
});

afterAll(async () => {
  rollBack();
  await expect(transaction).rejects.toBeInstanceOf(Rollback);
  await client.end();
});

async function createProfile(role: "backoffice" | "technician"): Promise<string> {
  const [user] = await tx.execute<{ id: string }>(
    sql`insert into auth.users (id, email)
        values (gen_random_uuid(), gen_random_uuid() || '@planning-test.example') returning id`,
  );
  await tx.execute(sql`
    insert into public.profiles (id, full_name, email, role)
    values (${user.id}, 'Testgebruiker', ${`${user.id}@planning-test.example`}, ${role})
  `);
  return user.id;
}

/** Runs a statement in a savepoint and expects the database to refuse it by this constraint. */
async function expectViolation(statement: ReturnType<typeof sql>, constraint: string) {
  await expect(tx.transaction((inner) => inner.execute(statement))).rejects.toMatchObject({
    cause: { constraint_name: constraint },
  });
}

describe("profiles.default_start_time", () => {
  it("is empty for a new profile and takes a quarter for a technician", async () => {
    const technician = await createProfile("technician");
    const read = () =>
      tx.execute(sql`select default_start_time from public.profiles where id = ${technician}`);
    expect((await read())[0]?.default_start_time).toBeNull();

    await tx.execute(
      sql`update public.profiles set default_start_time = '07:45' where id = ${technician}`,
    );
    expect((await read())[0]?.default_start_time).toBe("07:45:00");
  });

  it.each(["07:10", "07:30:30", "07:30:00.5"])("refuses %s", async (value) => {
    const technician = await createProfile("technician");
    await expectViolation(
      sql`update public.profiles set default_start_time = ${value} where id = ${technician}`,
      "profiles_default_start_time_quarter",
    );
  });

  it("refuses a start time for a backoffice user", async () => {
    const office = await createProfile("backoffice");
    await expectViolation(
      sql`update public.profiles set default_start_time = '07:30' where id = ${office}`,
      "profiles_default_start_time_technician_only",
    );
  });
});

describe("technician_day_starts", () => {
  const insert = (technician: string, day: string, time: string, by: string) => sql`
    insert into public.technician_day_starts (technician_id, day, start_time, updated_by)
    values (${technician}, ${day}, ${time}, ${by})
  `;

  it("holds one start time per technician per day", async () => {
    const office = await createProfile("backoffice");
    const technician = await createProfile("technician");
    await tx.execute(insert(technician, "2026-12-01", "13:00", office));
    await tx.execute(insert(technician, "2026-12-02", "13:00", office));

    await expectViolation(
      insert(technician, "2026-12-01", "09:00", office),
      "technician_day_starts_technician_id_day_pk",
    );
  });

  it("refuses a time that is no whole quarter", async () => {
    const office = await createProfile("backoffice");
    const technician = await createProfile("technician");
    await expectViolation(
      insert(technician, "2026-12-01", "09:05", office),
      "technician_day_starts_start_time_quarter",
    );
  });

  it("keeps a profile that a row refers to", async () => {
    const office = await createProfile("backoffice");
    const technician = await createProfile("technician");
    await tx.execute(insert(technician, "2026-12-01", "09:00", office));
    await expectViolation(
      sql`delete from public.profiles where id = ${technician}`,
      "technician_day_starts_technician_id_profiles_id_fk",
    );
    await expectViolation(
      sql`delete from public.profiles where id = ${office}`,
      "technician_day_starts_updated_by_profiles_id_fk",
    );
  });
});

describe("depot", () => {
  const insert = (id: number, by: string) => sql`
    insert into public.depot (id, street, postal_code, city, updated_by)
    values (${id}, 'Industriepark 7', '2300', 'Turnhout', ${by})
  `;

  it("has exactly one row, and every update moves its version forward", async () => {
    // A depot may exist already; this transaction is rolled back.
    await tx.execute(sql`delete from public.depot`);
    const office = await createProfile("backoffice");
    await tx.execute(insert(1, office));

    await expectViolation(insert(1, office), "depot_pkey");
    await expectViolation(insert(2, office), "depot_single_row");

    // An explicit old value shows that the trigger, not the writer, decides the version.
    const [row] = await tx.execute<{ moved: boolean }>(sql`
      with before as (select updated_at from public.depot)
      update public.depot set city = 'Geel', updated_at = '2000-01-01'
      from before returning depot.updated_at > before.updated_at as moved
    `);
    expect(row?.moved).toBe(true);
  });
});
