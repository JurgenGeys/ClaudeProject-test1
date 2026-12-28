import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";

vi.mock("server-only", () => ({}));

import { revokeInvitationProfile } from "@/lib/technicians/revoke";

// The rules of the price list in the database itself (BT-F02, migration 0014). Every test is
// rolled back.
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

afterAll(() => client.end());

async function rolledBack(test: (tx: Tx) => Promise<void>): Promise<void> {
  await expect(
    db.transaction(async (tx) => {
      await test(tx);
      throw new Rollback();
    }),
  ).rejects.toBeInstanceOf(Rollback);
}

/** The Postgres error code of a statement that must be refused; the transaction stays usable. */
async function refusedWith(tx: Tx, statement: ReturnType<typeof sql>): Promise<string | undefined> {
  try {
    await tx.transaction(async (inner) => {
      await inner.execute(statement);
    });
  } catch (error) {
    const { code, cause } = error as { code?: string; cause?: { code?: string } };
    return cause?.code ?? code;
  }
  return undefined;
}

const RESTRICT = "23001";
const CHECK = "23514";
const UNIQUE = "23505";

async function createProfile(tx: Tx, role: "backoffice" | "technician"): Promise<string> {
  const [user] = await tx.execute<{ id: string }>(
    sql`insert into auth.users (id, email)
        values (gen_random_uuid(), gen_random_uuid() || '@price-list-test.example') returning id`,
  );
  await tx.execute(sql`
    insert into public.profiles (id, full_name, email, role, invite_pending)
    values (${user.id}, 'Testgebruiker', ${`${user.id}@price-list-test.example`}, ${role},
      ${role === "technician"})
  `);
  return user.id;
}

async function createMaterial(tx: Tx, actor: string): Promise<string> {
  const [item] = await tx.execute<{ id: string }>(sql`
    insert into public.price_items (kind, description, unit, created_by)
    values ('material', 'Koperen leiding', 'meter', ${actor}) returning id
  `);
  return item.id;
}

const insertVersion = (item: string, actor: string, cents: number) => sql`
  insert into public.price_versions (price_item_id, valid_from, unit_price_cents, created_by)
  values (${item}, '2027-01-01', ${cents}, ${actor})
`;

describe("price_items", () => {
  it("has exactly the one labour row Arbeid, per hour and without a price", async () => {
    await rolledBack(async (tx) => {
      const rows = await tx.execute(sql`
        select i.description, i.unit, i.is_active, count(v.id)::int as versions
        from public.price_items i left join public.price_versions v on v.price_item_id = i.id
        where i.kind = 'labour' group by i.id
      `);
      expect([...rows]).toEqual([
        { description: "Arbeid", unit: "hour", is_active: true, versions: 0 },
      ]);
    });
  });

  it.each([
    [
      "a second labour row",
      UNIQUE,
      (actor: string) =>
        sql`insert into public.price_items (kind, description, unit, created_by)
            values ('labour', 'Nachtwerk', 'hour', ${actor})`,
    ],
    [
      "a material per hour",
      CHECK,
      (actor: string) =>
        sql`insert into public.price_items (kind, description, unit, created_by)
            values ('material', 'Advies', 'hour', ${actor})`,
    ],
    [
      "a material without an author",
      CHECK,
      () => sql`insert into public.price_items (kind, description, unit)
                values ('material', 'Leiding', 'meter')`,
    ],
    [
      "a description that is too long",
      CHECK,
      (actor: string) =>
        sql`insert into public.price_items (kind, description, unit, created_by)
            values ('material', ${"x".repeat(201)}, 'piece', ${actor})`,
    ],
  ])("refuses %s", async (_name, code, statement) => {
    await rolledBack(async (tx) => {
      const actor = await createProfile(tx, "backoffice");
      expect(await refusedWith(tx, statement(actor))).toBe(code);
    });
  });

  it("keeps the unit fixed, but lets the description change and moves updated_at", async () => {
    await rolledBack(async (tx) => {
      const item = await createMaterial(tx, await createProfile(tx, "backoffice"));
      expect(
        await refusedWith(tx, sql`update public.price_items set unit = 'piece' where id = ${item}`),
      ).toBe(RESTRICT);
      const [row] = await tx.execute<{ moved: boolean }>(sql`
        update public.price_items set description = 'Leiding 1/4' where id = ${item}
        returning updated_at > created_at as moved
      `);
      expect(row.moved).toBe(true);
    });
  });
});

describe("price_versions is append-only", () => {
  it("accepts new versions, € 0,00 included, but no amount outside the limits", async () => {
    await rolledBack(async (tx) => {
      const actor = await createProfile(tx, "backoffice");
      const item = await createMaterial(tx, actor);
      expect(await refusedWith(tx, insertVersion(item, actor, 0))).toBeUndefined();
      expect(await refusedWith(tx, insertVersion(item, actor, 1_000_000))).toBeUndefined();
      expect(await refusedWith(tx, insertVersion(item, actor, -1))).toBe(CHECK);
      expect(await refusedWith(tx, insertVersion(item, actor, 1_000_001))).toBe(CHECK);
    });
  });

  it("refuses UPDATE, DELETE and TRUNCATE, also for the owner of the table", async () => {
    await rolledBack(async (tx) => {
      const actor = await createProfile(tx, "backoffice");
      await tx.execute(insertVersion(await createMaterial(tx, actor), actor, 1250));
      for (const statement of [
        sql`update public.price_versions set unit_price_cents = 1`,
        sql`delete from public.price_versions`,
        sql`truncate public.price_versions`,
      ]) {
        expect(await refusedWith(tx, statement)).toBe(RESTRICT);
      }
    });
  });
});

describe("revoking an invitation", () => {
  it("refuses a profile that a price item refers to", async () => {
    await rolledBack(async (tx) => {
      const technician = await createProfile(tx, "technician");
      await createMaterial(tx, technician);
      expect(await revokeInvitationProfile(tx, technician)).toMatchObject({ kind: "has-records" });
    });
  });
});
