import { inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";
import {
  deleteEndedRecoveryRows,
  deleteRecoveryRowsOfEndedSessions,
  readDatabaseTime,
} from "@/lib/auth/recovery-rows";

// The upkeep of `recovery_sessions` (issues #40 and #42) against the real database (local Supabase
// in CI). Every test runs in a transaction that is rolled back.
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

const client = postgres(url, { max: 1, prepare: false });
let db: Db;
beforeAll(() => {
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

async function createProfile(tx: Tx, name: string): Promise<string> {
  const email = `${name.toLowerCase().replaceAll(" ", ".")}@recovery-rows-test.example`;
  const [user] = await tx.execute<{ id: string }>(
    sql`insert into auth.users (id, email) values (gen_random_uuid(), ${email}) returning id`,
  );
  await tx.execute(sql`
    insert into public.profiles (id, full_name, email, role, is_active, invite_pending)
    values (${user.id}, ${name}, ${email}, 'backoffice', true, false)
  `);
  return user.id;
}

/** A recovery row confirmed `secondsAgo` seconds before the (database) time of the transaction. */
async function createRow(tx: Tx, userId: string, secondsAgo: number): Promise<string> {
  const [row] = await tx.execute<{ session_id: string }>(sql`
    insert into public.recovery_sessions (session_id, user_id, verified_at)
    values (gen_random_uuid(), ${userId}, now() - make_interval(secs => ${secondsAgo}))
    returning session_id
  `);
  return row.session_id;
}

async function remaining(tx: Tx, ...ids: string[]): Promise<string[]> {
  const rows = await tx
    .select({ id: schema.recoverySessions.sessionId })
    .from(schema.recoverySessions)
    .where(inArray(schema.recoverySessions.sessionId, ids));
  return rows.map((row) => row.id).sort();
}

describe("readDatabaseTime", () => {
  it("returns the time of the database clock, rounded down to a millisecond", async () => {
    const before = Date.now();
    const time = await readDatabaseTime(db);
    const after = Date.now();
    // The database runs on the same machine in CI; a generous bound keeps this stable.
    expect(time.getTime()).toBeGreaterThan(before - 5_000);
    expect(time.getTime()).toBeLessThan(after + 5_000);
    expect(Number.isInteger(time.getTime())).toBe(true);
  });
});

describe("deleteEndedRecoveryRows (issue #40)", () => {
  it("deletes the own row and the older rows of the user, and keeps a link confirmed after the sign-out", async () => {
    await inRolledBackTransaction(async (tx) => {
      const sofie = await createProfile(tx, "Sofie Peeters");
      const yana = await createProfile(tx, "Yana Willems");
      const signedOutAfter = await readDatabaseTime(tx);

      const own = await createRow(tx, sofie, 0);
      const otherDeviceBefore = await createRow(tx, sofie, 3600);
      // Confirmed in the window between the sign-out of the other sessions and the delete: its
      // session is alive, so its restriction must stay.
      const confirmedLater = await createRow(tx, sofie, -60);
      const otherUserBefore = await createRow(tx, yana, 3600);

      await deleteEndedRecoveryRows(tx, {
        userId: sofie,
        ownSessionId: own,
        signedOutAfter,
      });

      expect(await remaining(tx, own, otherDeviceBefore, confirmedLater, otherUserBefore)).toEqual(
        [confirmedLater, otherUserBefore].sort(),
      );
    });
  });

  it("deletes the own row even when it is newer than the moment", async () => {
    await inRolledBackTransaction(async (tx) => {
      const sofie = await createProfile(tx, "Sofie Peeters");
      const own = await createRow(tx, sofie, -60);
      await deleteEndedRecoveryRows(tx, {
        userId: sofie,
        ownSessionId: own,
        signedOutAfter: await readDatabaseTime(tx),
      });
      expect(await remaining(tx, own)).toEqual([]);
    });
  });
});

describe("deleteRecoveryRowsOfEndedSessions (issue #42)", () => {
  async function createSession(tx: Tx, id: string, userId: string): Promise<void> {
    await tx.execute(sql`insert into auth.sessions (id, user_id) values (${id}, ${userId})`);
  }

  it("deletes only the rows whose Auth session no longer exists", async () => {
    await inRolledBackTransaction(async (tx) => {
      const sofie = await createProfile(tx, "Sofie Peeters");
      const current = await createRow(tx, sofie, 0);
      const alive = await createRow(tx, sofie, 60);
      // Expired for a long time, but its session is alive: the row must stay, or the session
      // would become a normal one.
      const aliveExpired = await createRow(tx, sofie, 3 * 24 * 3600);
      const gone = await createRow(tx, sofie, 60);
      const goneExpired = await createRow(tx, sofie, 3 * 24 * 3600);
      for (const id of [current, alive, aliveExpired]) {
        await createSession(tx, id, sofie);
      }

      await deleteRecoveryRowsOfEndedSessions(tx, { currentSessionId: current });

      expect(await remaining(tx, current, alive, aliveExpired, gone, goneExpired)).toEqual(
        [current, alive, aliveExpired].sort(),
      );
    });
  });

  it("deletes nothing when the new session is not visible in auth.sessions (it looks empty)", async () => {
    await inRolledBackTransaction(async (tx) => {
      const sofie = await createProfile(tx, "Sofie Peeters");
      const current = await createRow(tx, sofie, 0);
      const gone = await createRow(tx, sofie, 60);
      const goneExpired = await createRow(tx, sofie, 3 * 24 * 3600);
      // No row in auth.sessions at all, as if the table were empty or unreadable: the rows of
      // other sessions cannot be judged, so every row stays.
      await deleteRecoveryRowsOfEndedSessions(tx, { currentSessionId: current });

      expect(await remaining(tx, current, gone, goneExpired)).toEqual(
        [current, gone, goneExpired].sort(),
      );
    });
  });

  it("never deletes the row of the new session itself", async () => {
    await inRolledBackTransaction(async (tx) => {
      const sofie = await createProfile(tx, "Sofie Peeters");
      const current = await createRow(tx, sofie, 0);
      const other = await createRow(tx, sofie, 60);
      await createSession(tx, current, sofie);
      await deleteRecoveryRowsOfEndedSessions(tx, { currentSessionId: current });
      expect(await remaining(tx, current, other)).toEqual([current]);
    });
  });
});
