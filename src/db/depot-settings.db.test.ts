import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";

vi.mock("server-only", () => ({}));

import { queryDepot, saveDepotFields } from "@/lib/planning/depot";
import { queryTechnicianStartTimes, updateStartTimes } from "@/lib/planning/start-times";

// The queries behind B9 (BT-K03) against the real database, including the versions that refuse a
// save over a change of a colleague. The single tests are rolled back (the depot is emptied inside
// one); the race tests at the bottom commit and remove what they made.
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

async function createProfile(
  tx: Tx,
  role: "backoffice" | "technician",
  active = true,
): Promise<string> {
  const [user] = await tx.execute<{ id: string }>(
    sql`insert into auth.users (id, email)
        values (gen_random_uuid(), gen_random_uuid() || '@depot-settings-test.example') returning id`,
  );
  await tx.execute(sql`
    insert into public.profiles (id, full_name, email, role, is_active, deactivated_at)
    values (${user.id}, 'Testgebruiker', ${`${user.id}@depot-settings-test.example`}, ${role},
      ${active}, ${active ? null : sql`now()`})
  `);
  return user.id;
}

const ADDRESS = { street: "Industriepark 7", postalCode: "2300", city: "Turnhout" };

describe("saving the depot", () => {
  it("inserts once, then only updates with the current version", async () => {
    await rolledBack(async (tx) => {
      await tx.execute(sql`delete from public.depot`);
      const actor = await createProfile(tx, "backoffice");

      expect(await queryDepot(tx)).toBeNull();
      expect(await saveDepotFields(tx, actor, null, ADDRESS)).toEqual({
        kind: "saved",
        changedFields: ["street", "postal_code", "city"],
      });
      // A second page that also showed "no depot" does not overwrite it.
      expect(await saveDepotFields(tx, actor, null, ADDRESS)).toEqual({ kind: "changed" });

      const first = (await queryDepot(tx))!;
      expect(first).toMatchObject(ADDRESS);
      expect(await saveDepotFields(tx, actor, first.version, { ...ADDRESS, city: "Geel" })).toEqual(
        { kind: "saved", changedFields: ["city"] },
      );
      // The version moved on, so the old page is refused.
      expect(await saveDepotFields(tx, actor, first.version, ADDRESS)).toEqual({
        kind: "changed",
      });
      expect((await queryDepot(tx))!.city).toBe("Geel");
    });
  });
});

describe("saving start times", () => {
  it("lists active technicians only and writes all changes or none", async () => {
    await rolledBack(async (tx) => {
      const one = await createProfile(tx, "technician");
      const two = await createProfile(tx, "technician");
      const off = await createProfile(tx, "technician", false);
      const office = await createProfile(tx, "backoffice");
      const startTimes = async () =>
        new Map((await queryTechnicianStartTimes(tx)).map((row) => [row.id, row.startTime]));

      const listed = await startTimes();
      expect(listed.has(one) && listed.has(two)).toBe(true);
      expect(listed.has(off) || listed.has(office)).toBe(false);

      expect(
        await updateStartTimes(tx, [{ technicianId: one, previous: null, startTime: "07:30" }]),
      ).toBe(true);
      expect((await startTimes()).get(one)).toBe("07:30");

      // One stale row (`one` is 07:30 by now) keeps the other row from being written too.
      expect(
        await updateStartTimes(tx, [
          { technicianId: two, previous: null, startTime: "08:00" },
          { technicianId: one, previous: null, startTime: "09:00" },
        ]),
      ).toBe(false);
      expect((await startTimes()).get(two)).toBeNull();

      for (const technicianId of [off, office]) {
        expect(
          await updateStartTimes(tx, [{ technicianId, previous: null, startTime: "08:00" }]),
        ).toBe(false);
      }
      expect(
        await updateStartTimes(tx, [{ technicianId: one, previous: "07:30", startTime: null }]),
      ).toBe(true);
      expect((await startTimes()).get(one)).toBeNull();
    });
  });
});

/**
 * Two saves at the same moment, on two connections that really commit. The first transaction is
 * held open after its write, so the second one has to wait for it.
 */
describe("two saves at the same moment", () => {
  const extraClients: postgres.Sql[] = [];
  function connect(options: postgres.Options<Record<string, never>> = {}) {
    const extra = postgres(url!, { max: 1, prepare: false, ...options });
    extraClients.push(extra);
    return drizzle(extra, { schema });
  }
  afterAll(async () => {
    await Promise.all(extraClients.map((extra) => extra.end()));
  });

  /** Runs `second` while the transaction of `first` is still open, then lets `first` commit. */
  async function race<T>(
    firstDb: typeof db,
    secondDb: typeof db,
    first: (tx: Tx) => Promise<T>,
    second: (tx: Tx) => Promise<T>,
  ): Promise<[T, T]> {
    let release!: () => void;
    const mayCommit = new Promise<void>((resolve) => (release = resolve));
    let written!: () => void;
    const firstWrote = new Promise<void>((resolve) => (written = resolve));
    const running = firstDb.transaction(async (tx) => {
      const outcome = await first(tx);
      written();
      await mayCommit;
      return outcome;
    });
    await firstWrote;

    let finished = false;
    const waiting = secondDb.transaction(second).finally(() => (finished = true));
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(finished).toBe(false);

    release();
    return [await running, await waiting];
  }

  it("lets one start time save win; the other waits and is refused", async () => {
    const id = await db.transaction((tx) => createProfile(tx, "technician"));
    try {
      const save = (startTime: string) => (tx: Tx) =>
        updateStartTimes(tx, [{ technicianId: id, previous: null, startTime }]);

      expect(await race(connect(), connect(), save("07:30"), save("09:00"))).toEqual([true, false]);
      const [profile] = await db
        .select({ startTime: schema.profiles.defaultStartTime })
        .from(schema.profiles)
        .where(eq(schema.profiles.id, id));
      expect(profile.startTime).toBe("07:30:00");
    } finally {
      await db.execute(sql`delete from public.profiles where id = ${id}`);
      await db.execute(sql`delete from auth.users where id = ${id}`);
    }
  });

  it("lets one of two first saves of the depot win", async () => {
    // There is only one depot row and other test files use it at the same time, so this race
    // runs on a private copy of the table (same primary key, no foreign key to a profile).
    const copy = `depot_race_${Date.now()}`;
    await db.execute(sql.raw(`create schema ${copy}`));
    try {
      await db.execute(sql.raw(`create table ${copy}.depot (like public.depot including all)`));
      const onCopy = () => connect({ connection: { search_path: `${copy},public` } });
      const actor = "11111111-1111-4111-8111-111111111111";
      const save = (city: string) => (tx: Tx) =>
        saveDepotFields(tx, actor, null, { ...ADDRESS, city });

      const [first, second] = await race(onCopy(), onCopy(), save("Turnhout"), save("Geel"));
      expect(first.kind).toBe("saved");
      expect(second).toEqual({ kind: "changed" });
      expect(await db.execute(sql.raw(`select city from ${copy}.depot`))).toMatchObject([
        { city: "Turnhout" },
      ]);
    } finally {
      await db.execute(sql.raw(`drop schema ${copy} cascade`));
    }
  });
});
