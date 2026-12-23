import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";

vi.mock("server-only", () => ({}));

import { queryDepot, saveDepotFields } from "@/lib/planning/depot";
import { queryTechnicianStartTimes, updateStartTimes } from "@/lib/planning/start-times";

// The queries behind B9 (BT-K03) against the real database, including the versions that refuse a
// save over a change of a colleague. Every test is rolled back; the depot is emptied inside it.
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
