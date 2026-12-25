import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";

vi.mock("server-only", () => ({}));

import {
  countOtherOpenTasks,
  queryCalendarTasks,
  queryCalendarTechnicians,
  queryUnplannedTasks,
} from "@/lib/planning/calendar";
import { changeDayStart, queryDayStarts, queryDayStartsFrom } from "@/lib/planning/day-starts";

// The queries behind the calendar (B8) against the real database. Everything is rolled back.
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

async function createProfile(
  tx: Tx,
  role: "backoffice" | "technician",
  { active = true, invited = false } = {},
): Promise<string> {
  const [user] = await tx.execute<{ id: string }>(
    sql`insert into auth.users (id, email)
        values (gen_random_uuid(), gen_random_uuid() || '@calendar-test.example') returning id`,
  );
  await tx.execute(sql`
    insert into public.profiles
      (id, full_name, email, role, is_active, deactivated_at, invite_pending, default_start_time)
    values (${user.id}, 'Testgebruiker', ${`${user.id}@calendar-test.example`}, ${role},
      ${active}, ${active ? null : sql`now()`}, ${invited},
      ${role === "technician" ? "07:30" : null})
  `);
  return user.id;
}

describe("the queries of the calendar", () => {
  it("US-15 AC-4: reads the planned tasks of the period, without open and cancelled ones", async () => {
    await expect(
      db.transaction(async (tx) => {
        const office = await createProfile(tx, "backoffice");
        const technician = await createProfile(tx, "technician");
        const switchedOff = await createProfile(tx, "technician", { active: false });
        const invited = await createProfile(tx, "technician", { invited: true });
        const [customer] = await tx
          .insert(schema.customers)
          .values({ name: "Kalenderklant", createdBy: office })
          .returning({ id: schema.customers.id });
        const base = {
          customerId: customer!.id,
          locationStreet: "Teststraat 1",
          locationPostalCode: "2440",
          locationCity: "Geel",
          workType: "repair" as const,
          instructions: "Test",
          startTime: "10:00",
          createdBy: office,
          updatedBy: office,
        };
        const planned = { assigneeId: technician, status: "assigned" as const };
        // A period far in the future, so tasks of other tests cannot be in it.
        const inserted = await tx
          .insert(schema.tasks)
          .values([
            { ...base, ...planned, scheduledDate: "2090-03-06" },
            { ...base, ...planned, scheduledDate: "2090-03-12" },
            { ...base, ...planned, scheduledDate: "2090-03-13" },
            { ...base, scheduledDate: "2090-03-06", status: "open" },
            {
              ...base,
              scheduledDate: "2090-03-06",
              assigneeId: technician,
              status: "cancelled",
              cancelledAt: new Date(),
              cancelledBy: office,
            },
          ])
          .returning({ number: schema.tasks.number });

        const rows = await queryCalendarTasks(tx, "2090-03-06", "2090-03-12");
        expect(rows.map((row) => row.number).sort()).toEqual([
          inserted[0]!.number,
          inserted[1]!.number,
        ]);
        expect(rows.find((row) => row.day === "2090-03-06")).toMatchObject({
          startTime: "10:00",
          estimatedMinutes: 45,
          technicianId: technician,
          status: "assigned",
          customerName: "Kalenderklant",
          city: "Geel",
        });

        const technicians = await queryCalendarTechnicians(tx);
        const ids = technicians.map((row) => row.id);
        expect(ids).toEqual(expect.arrayContaining([technician, switchedOff]));
        expect(ids).not.toContain(invited);
        expect(ids).not.toContain(office);
        expect(technicians.find((row) => row.id === technician)?.startTime).toBe("07:30");
        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);
  });

  it("US-17 AC-1: reads the open tasks of before today and of the period, and counts the rest", async () => {
    await expect(
      db.transaction(async (tx) => {
        const office = await createProfile(tx, "backoffice");
        const technician = await createProfile(tx, "technician");
        const [customer] = await tx
          .insert(schema.customers)
          .values({ name: "Kalenderklant", createdBy: office })
          .returning({ id: schema.customers.id });
        const open = {
          customerId: customer!.id,
          locationStreet: "Teststraat 1",
          locationPostalCode: "2440",
          locationCity: "Geel",
          workType: "repair" as const,
          instructions: "Test",
          startTime: "10:00",
          status: "open" as const,
          createdBy: office,
          updatedBy: office,
        };
        // Today is 2090-03-06 and the period is the week after; other tests may have open tasks.
        const [today, from, to] = ["2090-03-06", "2090-03-13", "2090-03-19"];
        const otherBefore = await countOtherOpenTasks(tx, today, from, to);
        const inserted = await tx
          .insert(schema.tasks)
          .values([
            { ...open, scheduledDate: "2090-03-13" },
            { ...open, scheduledDate: "2090-03-05" },
            { ...open, scheduledDate: "2090-03-19" },
            { ...open, scheduledDate: "2090-03-06" },
            { ...open, scheduledDate: "2090-03-20" },
            { ...open, scheduledDate: "2090-03-13", status: "assigned", assigneeId: technician },
          ])
          .returning({ number: schema.tasks.number });
        const [first, late, last] = inserted.map((row) => row.number);

        const rows = await queryUnplannedTasks(tx, today, from, to);
        const own = rows.filter((row) => inserted.some(({ number }) => number === row.number));
        expect(own.map((row) => row.number)).toEqual([late, first, last]);
        expect(own[0]).toMatchObject({
          day: "2090-03-05",
          startTime: "10:00",
          estimatedMinutes: 45,
          customerName: "Kalenderklant",
          city: "Geel",
        });
        // The task of today (before the period) and the one after it.
        expect(await countOtherOpenTasks(tx, today, from, to)).toBe(otherBefore + 2);
        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);
  });

  it("BT-K07: keeps one other start time per technician and day, and removes it", async () => {
    await expect(
      db.transaction(async (tx) => {
        const office = await createProfile(tx, "backoffice");
        const technician = await createProfile(tx, "technician");
        const switchedOff = await createProfile(tx, "technician", { active: false });
        const day = "2090-03-09";
        const change = (technicianId: string, startTime: string | null) =>
          changeDayStart(tx, office, { technicianId, day, startTime });
        const stored = async () =>
          (await queryDayStarts(tx, day, day)).filter((row) => row.technicianId === technician);

        expect(await change(technician, "09:00")).toMatchObject({ kind: "saved", changed: true });
        await change(technician, "10:15");
        expect(await stored()).toEqual([{ technicianId: technician, day, startTime: "10:15" }]);
        expect(await queryDayStartsFrom(tx, day)).toEqual(expect.arrayContaining(await stored()));
        expect(await queryDayStarts(tx, "2090-03-10", "2090-03-12")).toEqual([]);

        // The default start time of `createProfile` is 07:30: that is no deviation.
        expect(await change(technician, "07:30")).toMatchObject({ changed: true });
        expect(await stored()).toEqual([]);
        expect(await change(technician, null)).toMatchObject({ changed: false });

        for (const other of [office, switchedOff]) {
          expect(await change(other, "09:00")).toEqual({ kind: "unavailable" });
        }
        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);
  });
});
