import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";
import { repairAuthBan } from "@/lib/technicians/ban-repair";

const { createSupabaseAdminClient } = vi.hoisted(() => ({ createSupabaseAdminClient: vi.fn() }));

// Correcting the block of an Auth account (issue #62) against the real database (local Supabase in
// CI): the rules about who is compared, and the row lock that keeps it from undoing a switch-off
// or switch-on that is busy. The data is committed (two connections must see each other's locks)
// and removed again.
vi.mock("server-only", () => ({}));
// `changeAuthBan` makes its own admin client; the tests hand it a stand-in that records the blocks.
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient }));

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

let db: Db;
beforeAll(() => {
  db = connect();
});
afterAll(async () => {
  await Promise.all(clients.map((client) => client.end()));
});

const emailSuffix = "@ban-repair-test.example";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function removeTestData() {
  await db.execute(sql`delete from public.profiles where email like ${"%" + emailSuffix}`);
  await db.execute(sql`delete from auth.users where email like ${"%" + emailSuffix}`);
}

async function createProfile(
  name: string,
  fields: { role?: string; isActive?: boolean; invitePending?: boolean } = {},
): Promise<string> {
  const email = `${name.toLowerCase().replaceAll(" ", ".")}${emailSuffix}`;
  const [user] = await db.execute<{ id: string }>(
    sql`insert into auth.users (id, email) values (gen_random_uuid(), ${email}) returning id`,
  );
  const isActive = fields.isActive ?? true;
  await db.execute(sql`
    insert into public.profiles (id, full_name, email, role, is_active, deactivated_at, invite_pending)
    values (${user.id}, ${name}, ${email}, ${fields.role ?? "technician"}, ${isActive},
            ${isActive ? null : new Date().toISOString()}, ${fields.invitePending ?? false})
  `);
  return user.id;
}

/** A stand-in for the Supabase admin client that records the blocks it is asked to set. */
function fakeAdmin() {
  const updateUserById = vi.fn().mockResolvedValue({ error: null });
  createSupabaseAdminClient.mockReturnValue({ auth: { admin: { updateUserById } } });
  return { updateUserById };
}

describe("repairAuthBan", () => {
  it("compares only technicians who chose their password, with what the profile says", async () => {
    await removeTestData();
    try {
      const active = await createProfile("Active Tech");
      const off = await createProfile("Off Tech", { isActive: false });
      const invited = await createProfile("Invited Tech", { invitePending: true });
      const office = await createProfile("Office User", { role: "backoffice" });

      const lift = fakeAdmin();
      expect(await repairAuthBan(db, active, true)).toBe("repaired");
      expect(lift.updateUserById).toHaveBeenCalledWith(active, { ban_duration: "none" });

      const set = fakeAdmin();
      expect(await repairAuthBan(db, off, false)).toBe("repaired");
      expect(set.updateUserById).toHaveBeenCalledWith(off, { ban_duration: "87600h" });

      const none = fakeAdmin();
      expect(await repairAuthBan(db, active, false)).toBe("consistent");
      expect(await repairAuthBan(db, off, true)).toBe("consistent");
      expect(await repairAuthBan(db, invited, true)).toBe("not-applicable");
      expect(await repairAuthBan(db, office, true)).toBe("not-applicable");
      expect(await repairAuthBan(db, crypto.randomUUID(), true)).toBe("not-applicable");
      expect(none.updateUserById).not.toHaveBeenCalled();
    } finally {
      await removeTestData();
    }
  });

  it("waits for a switch-off that is busy and then finds both in agreement, so it cannot undo it", async () => {
    await removeTestData();
    try {
      const kevin = await createProfile("Race Kevin");
      const switcher = connect();
      let release!: () => void;
      const mayCommit = new Promise<void>((resolve) => (release = resolve));
      let switchedOff!: () => void;
      const done = new Promise<void>((resolve) => (switchedOff = resolve));

      // The switch-off of `deactivateTechnician`: the profile is locked and set to inactive, the
      // block is set, the commit is still to come.
      const switchOff = switcher.transaction(async (tx) => {
        await tx
          .update(schema.profiles)
          .set({ isActive: false, deactivatedAt: sql`now()` })
          .where(eq(schema.profiles.id, kevin));
        switchedOff();
        await mayCommit;
      });
      await done;

      // A sign-in that Auth refuses with `user_banned` arrives meanwhile: the committed profile
      // still says "active", the block says "blocked".
      const { updateUserById } = fakeAdmin();
      let finished = false;
      const repair = repairAuthBan(db, kevin, true).finally(() => (finished = true));
      await sleep(400);
      expect(finished).toBe(false);

      release();
      await switchOff;
      expect(await repair).toBe("consistent");
      expect(updateUserById).not.toHaveBeenCalled();
    } finally {
      await removeTestData();
    }
  });
});

// The event `auth_ban_repaired` (ADR-0007, issue #176). `audit_events` rows younger than 90 days
// cannot be deleted, so these tests run inside a transaction that is always rolled back: the
// repair opens its own transaction as a savepoint of it.
class Rollback extends Error {}

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

async function inRolledBackTransaction(work: (tx: Tx) => Promise<void>): Promise<void> {
  await expect(
    db.transaction(async (tx) => {
      await work(tx);
      throw new Rollback();
    }),
  ).rejects.toBeInstanceOf(Rollback);
}

async function insertProfile(tx: Tx, name: string, isActive: boolean): Promise<string> {
  const email = `${name.toLowerCase().replaceAll(" ", ".")}${emailSuffix}`;
  const [user] = await tx.execute<{ id: string }>(
    sql`insert into auth.users (id, email) values (gen_random_uuid(), ${email}) returning id`,
  );
  await tx.execute(sql`
    insert into public.profiles (id, full_name, email, role, is_active, deactivated_at)
    values (${user.id}, ${name}, ${email}, 'technician', ${isActive},
            ${isActive ? null : new Date().toISOString()})
  `);
  return user.id;
}

const repairEvents = (tx: Tx, id: string) =>
  tx.execute<{
    actor_id: string | null;
    outcome: string;
    object_type: string;
    details: unknown;
  }>(sql`
    select actor_id, outcome, object_type, details from public.audit_events
    where action = 'auth_ban_repaired' and object_id = ${id}
  `);

describe("repairAuthBan: the audit event (issue #176)", () => {
  it.each([
    ["lifts a block", true, true, "unblocked"],
    ["sets a block", false, false, "blocked"],
  ])(
    "%s and writes the direction, the profile and nothing else",
    async (_name, active, authBanned, direction) => {
      await inRolledBackTransaction(async (tx) => {
        const id = await insertProfile(tx, "Repair Event", active);
        fakeAdmin();
        expect(await repairAuthBan(tx as unknown as Db, id, authBanned)).toBe("repaired");
        const rows = await repairEvents(tx, id);
        expect(rows).toEqual([
          { actor_id: null, outcome: "success", object_type: "profile", details: { direction } },
        ]);
        // Privacy: the row holds no address, name or IP address anywhere.
        const [raw] = await tx.execute<{ row: string }>(sql`
        select audit_events::text as row from public.audit_events
        where action = 'auth_ban_repaired' and object_id = ${id}
      `);
        expect(raw.row).not.toContain("@");
        expect(raw.row).not.toContain("Repair Event");
        expect(raw.row).not.toMatch(/\d+\.\d+\.\d+\.\d+/);
      });
    },
  );

  it("writes no event when profile and Auth agree, or when there is nothing to compare", async () => {
    await inRolledBackTransaction(async (tx) => {
      const active = await insertProfile(tx, "Repair Agree", true);
      const off = await insertProfile(tx, "Repair Agree Off", false);
      const { updateUserById } = fakeAdmin();
      await repairAuthBan(tx as unknown as Db, active, false);
      await repairAuthBan(tx as unknown as Db, off, true);
      await repairAuthBan(tx as unknown as Db, crypto.randomUUID(), true);
      expect(updateUserById).not.toHaveBeenCalled();
      expect(await repairEvents(tx, active)).toHaveLength(0);
      expect(await repairEvents(tx, off)).toHaveLength(0);
    });
  });

  it("leaves no event behind when Auth refuses (the event is part of the repair)", async () => {
    await inRolledBackTransaction(async (tx) => {
      const id = await insertProfile(tx, "Repair Refused", true);
      const { updateUserById } = fakeAdmin();
      updateUserById.mockResolvedValue({ error: new Error("refused") });
      await expect(repairAuthBan(tx as unknown as Db, id, true)).rejects.toThrow();
      expect(await repairEvents(tx, id)).toHaveLength(0);
    });
  });

  it("does not touch Auth when the event cannot be written", async () => {
    await inRolledBackTransaction(async (tx) => {
      const id = await insertProfile(tx, "Repair No Log", true);
      const { updateUserById } = fakeAdmin();
      // The table refuses the insert for this test only (a savepoint inside the rolled-back transaction).
      await tx.execute(
        sql`alter table public.audit_events add constraint ban_repair_test_refuse check (false) not valid`,
      );
      await expect(repairAuthBan(tx as unknown as Db, id, true)).rejects.toThrow();
      expect(updateUserById).not.toHaveBeenCalled();
    });
  });
});
