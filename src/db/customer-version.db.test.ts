import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";
import { queryCustomerDetail } from "@/lib/customers/list";
import { insertCustomer, updateCustomerFields } from "@/lib/customers/save";
import type { CustomerInput } from "@/lib/validation/customer";

import type { Database } from "./client";

// The version of a customer (ADR-0003, addition of 17/12/2026; issue #73) against the real
// database (local Supabase in CI): the `customers_set_updated_at` trigger that sets `updated_at`
// for every writer, the version check of `updateCustomerFields` that refuses a lost update, and
// two people saving the same customer at the same moment.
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

const clients: postgres.Sql[] = [];
function connect(): Db {
  const client = postgres(url!, { max: 1, prepare: false });
  clients.push(client);
  return drizzle(client, { schema });
}

let db: Db;
beforeAll(() => {
  db = connect();
});
afterAll(async () => {
  await Promise.all(clients.map((client) => client.end()));
});

async function inRolledBackTransaction(work: (tx: Tx) => Promise<void>): Promise<void> {
  await expect(
    db.transaction(async (tx) => {
      await work(tx);
      throw new Rollback();
    }),
  ).rejects.toBeInstanceOf(Rollback);
}

const emailSuffix = "@customer-version-test.example";
const asDb = (tx: Pick<Db, "execute">) => tx as unknown as Database;

async function createProfile(tx: Pick<Db, "execute">, name: string): Promise<string> {
  const email = `${name.toLowerCase().replaceAll(" ", ".")}${emailSuffix}`;
  const [user] = await tx.execute<{ id: string }>(
    sql`insert into auth.users (id, email) values (gen_random_uuid(), ${email}) returning id`,
  );
  await tx.execute(sql`
    insert into public.profiles (id, full_name, email, role)
    values (${user.id}, ${name}, ${email}, 'backoffice')
  `);
  return user.id;
}

function customerData(overrides: Partial<CustomerInput> = {}): CustomerInput {
  return {
    name: "Versie Bakkerij",
    street: null,
    postalCode: null,
    city: "Turnhout",
    phone: null,
    email: null,
    notes: null,
    customerKind: null,
    enterpriseNumber: null,
    billingStreet: null,
    billingPostalCode: null,
    billingCity: null,
    packageCustomerNumber: null,
    ...overrides,
  };
}

/** A saved customer and the version a form would have been opened with. */
async function seedCustomer(tx: Tx | Db, office: string) {
  const id = await insertCustomer(tx, office, customerData());
  return { id, version: await readVersion(tx, id) };
}

async function readVersion(tx: Tx | Db, id: string): Promise<string> {
  return (await queryCustomerDetail(asDb(tx), id))!.version;
}

async function readCustomer(tx: Tx | Db, id: string) {
  const [row] = await tx.execute<{ name: string; city: string | null; phone: string | null }>(
    sql`select name, city, phone from public.customers where id = ${id}`,
  );
  return row;
}

describe("the customers updated_at trigger (ADR-0003)", () => {
  it("changes the version on a raw SQL update that does not mention updated_at", async () => {
    await inRolledBackTransaction(async (tx) => {
      const office = await createProfile(tx, "Version Office");
      const customer = await seedCustomer(tx, office);
      await tx.execute(sql`update public.customers set city = 'Raw' where id = ${customer.id}`);
      expect(await readVersion(tx, customer.id)).not.toBe(customer.version);
    });
  });

  it("overrides an updated_at that the writer gives, and never goes back", async () => {
    await inRolledBackTransaction(async (tx) => {
      const office = await createProfile(tx, "Version Office");
      const customer = await seedCustomer(tx, office);
      await tx.execute(
        sql`update public.customers set updated_at = '2000-01-01T00:00:00Z' where id = ${customer.id}`,
      );
      const first = await readVersion(tx, customer.id);
      expect(first > customer.version).toBe(true);
      // A new update right after: strictly greater, also within one transaction (one now()).
      await tx.execute(sql`update public.customers set city = 'Twee' where id = ${customer.id}`);
      expect((await readVersion(tx, customer.id)) > first).toBe(true);
    });
  });

  it("changes the version even for an update that changes nothing, and leaves other rows alone", async () => {
    await inRolledBackTransaction(async (tx) => {
      const office = await createProfile(tx, "Version Office");
      const one = await seedCustomer(tx, office);
      const two = await seedCustomer(tx, office);
      await tx.execute(sql`update public.customers set name = name where id = ${one.id}`);
      expect(await readVersion(tx, one.id)).not.toBe(one.version);
      expect(await readVersion(tx, two.id)).toBe(two.version);
    });
  });

  it("does not change created_at, and the trigger is on the table with Row Level Security still on", async () => {
    await inRolledBackTransaction(async (tx) => {
      const office = await createProfile(tx, "Version Office");
      const customer = await seedCustomer(tx, office);
      const [before] = await tx.execute<{ created_at: string }>(
        sql`select created_at from public.customers where id = ${customer.id}`,
      );
      await tx.execute(sql`update public.customers set city = 'x' where id = ${customer.id}`);
      const [after] = await tx.execute<{ created_at: string }>(
        sql`select created_at from public.customers where id = ${customer.id}`,
      );
      expect(after.created_at).toEqual(before.created_at);
      const triggers = await tx.execute<{ tgname: string }>(
        sql`select tgname from pg_trigger where tgrelid = 'public.customers'::regclass and not tgisinternal`,
      );
      expect(triggers.map((row) => row.tgname)).toContain("customers_set_updated_at");
      const [table] = await tx.execute<{ relrowsecurity: boolean }>(
        sql`select relrowsecurity from pg_class where oid = 'public.customers'::regclass`,
      );
      expect(table.relrowsecurity).toBe(true);
    });
  });

  it("reads the version in an explicit UTC format with microseconds, whatever the session settings", async () => {
    await inRolledBackTransaction(async (tx) => {
      const office = await createProfile(tx, "Version Office");
      const customer = await seedCustomer(tx, office);
      expect(customer.version).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z$/);
      await tx.execute(sql`set local timezone = 'Asia/Tokyo'`);
      await tx.execute(sql`set local datestyle = 'German'`);
      expect(await readVersion(tx, customer.id)).toBe(customer.version);
      const outcome = await updateCustomerFields(
        tx,
        customer.id,
        customer.version,
        customerData({ city: "Retie" }),
      );
      expect(outcome).toEqual({ kind: "updated", changedFields: ["city"] });
    });
  });
});

describe("updateCustomerFields: the version check", () => {
  it("saves with the version the form was opened with, and gives the customer a new version", async () => {
    await inRolledBackTransaction(async (tx) => {
      const office = await createProfile(tx, "Version Office");
      const customer = await seedCustomer(tx, office);
      expect(
        await updateCustomerFields(
          tx,
          customer.id,
          customer.version,
          customerData({ city: "Retie", phone: "014 41 22 87" }),
        ),
      ).toEqual({ kind: "updated", changedFields: ["city", "phone"] });
      expect(await readCustomer(tx, customer.id)).toMatchObject({ city: "Retie" });
      expect(await readVersion(tx, customer.id)).not.toBe(customer.version);
    });
  });

  it("refuses the old form after a save, and saves nothing (no lost update)", async () => {
    await inRolledBackTransaction(async (tx) => {
      const office = await createProfile(tx, "Version Office");
      const customer = await seedCustomer(tx, office);
      await updateCustomerFields(
        tx,
        customer.id,
        customer.version,
        customerData({ city: "Eerst" }),
      );
      expect(
        await updateCustomerFields(
          tx,
          customer.id,
          customer.version,
          customerData({ city: "Tweede", phone: "0472 58 61 14" }),
        ),
      ).toEqual({ kind: "changed" });
      expect(await readCustomer(tx, customer.id)).toMatchObject({ city: "Eerst", phone: null });
    });
  });

  it("makes an open form 'changed' after a raw SQL update by another writer", async () => {
    await inRolledBackTransaction(async (tx) => {
      const office = await createProfile(tx, "Version Office");
      const customer = await seedCustomer(tx, office);
      await tx.execute(
        sql`update public.customers set city = 'Van een script' where id = ${customer.id}`,
      );
      expect(
        await updateCustomerFields(tx, customer.id, customer.version, customerData({ city: "X" })),
      ).toEqual({ kind: "changed" });
      expect((await readCustomer(tx, customer.id)).city).toBe("Van een script");
    });
  });

  it("notices a change of one microsecond (the version is not rounded to milliseconds)", async () => {
    await inRolledBackTransaction(async (tx) => {
      const office = await createProfile(tx, "Version Office");
      const customer = await seedCustomer(tx, office);
      const [row] = await tx.execute<{ next: string }>(sql`
        select to_char((updated_at + interval '1 microsecond') at time zone 'UTC',
                       'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as next
        from public.customers where id = ${customer.id}
      `);
      expect(row.next).not.toBe(customer.version);
      expect(
        await updateCustomerFields(tx, customer.id, row.next, customerData({ city: "X" })),
      ).toEqual({ kind: "changed" });
      expect((await readCustomer(tx, customer.id)).city).toBe("Turnhout");
    });
  });

  it("says 'not-found' for an unknown customer, also with a version that matches nothing", async () => {
    await inRolledBackTransaction(async (tx) => {
      expect(
        await updateCustomerFields(
          tx,
          "00000000-0000-4000-8000-000000000000",
          "2026-12-17T20:18:36.123456Z",
          customerData(),
        ),
      ).toEqual({ kind: "not-found" });
    });
  });
});

// The next test needs two connections that see each other's locks, so its data is committed and
// removed again afterwards.
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function removeTestData() {
  const like = `%${emailSuffix}`;
  await db.execute(sql`
    delete from public.customers where created_by in
      (select id from public.profiles where email like ${like})
  `);
  await db.execute(sql`delete from public.profiles where email like ${like}`);
  await db.execute(sql`delete from auth.users where email like ${like}`);
}

describe("updateCustomerFields: two people at the same moment", () => {
  it("two saves of the same form: the second waits, then sees the new version and is refused (no lost update)", async () => {
    await removeTestData();
    const office = await createProfile(db, "Version Office");
    const customer = await seedCustomer(db, office);
    try {
      const firstConnection = connect();
      let release!: () => void;
      const mayCommit = new Promise<void>((resolve) => (release = resolve));
      let ready!: () => void;
      const isReady = new Promise<void>((resolve) => (ready = resolve));
      const first = firstConnection.transaction(async (tx) => {
        const outcome = await updateCustomerFields(
          tx,
          customer.id,
          customer.version,
          customerData({ phone: "Van Sofie" }),
        );
        ready();
        await mayCommit;
        return outcome;
      });
      await isReady;

      let finished = false;
      const second = connect()
        .transaction((tx) =>
          updateCustomerFields(
            tx,
            customer.id,
            customer.version,
            customerData({ phone: "Van Els" }),
          ),
        )
        .finally(() => (finished = true));
      await sleep(400);
      // The second save waits for the lock instead of overwriting.
      expect(finished).toBe(false);

      release();
      expect(await first).toEqual({ kind: "updated", changedFields: ["phone"] });
      expect(await second).toEqual({ kind: "changed" });
      expect(await readCustomer(db, customer.id)).toMatchObject({ phone: "Van Sofie" });
    } finally {
      await removeTestData();
    }
  });
});
