import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";
import { isSessionTooOld } from "@/lib/auth/session-age";
import { readSessionStartedAt } from "@/lib/auth/session-started";

// The start of a session (ADR-0008) against the real `auth.sessions` of the local Supabase in CI.
// Every test runs in a transaction that is rolled back.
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

async function createUser(tx: Tx): Promise<string> {
  const [user] = await tx.execute<{ id: string }>(
    sql`insert into auth.users (id, email) values (gen_random_uuid(), 'session-started@session-started-test.example') returning id`,
  );
  return user.id;
}

/** An Auth session that was created `seconds` seconds before the database time of the transaction. */
async function createSession(tx: Tx, userId: string, seconds: number): Promise<string> {
  const [session] = await tx.execute<{ id: string }>(sql`
    insert into auth.sessions (id, user_id, created_at)
    values (gen_random_uuid(), ${userId}, now() - make_interval(secs => ${seconds}))
    returning id
  `);
  return session.id;
}

async function databaseNow(tx: Tx): Promise<Date> {
  const [row] = await tx.execute<{ ms: number }>(
    sql`select (extract(epoch from now()) * 1000)::float8 as ms`,
  );
  return new Date(Number(row.ms));
}

describe("readSessionStartedAt", () => {
  it("returns the creation time of the Auth session, to the second", async () => {
    await inRolledBackTransaction(async (tx) => {
      const id = await createSession(tx, await createUser(tx), 3 * 24 * 3600);
      const now = await databaseNow(tx);
      const started = await readSessionStartedAt(tx, id);
      expect(started).not.toBeNull();
      expect(Math.abs(now.getTime() - started!.getTime() - 3 * 24 * 3600 * 1000)).toBeLessThan(
        1000,
      );
    });
  });

  it("is what the 7-day rule judges: a minute under passes, a minute over does not", async () => {
    await inRolledBackTransaction(async (tx) => {
      const now = await databaseNow(tx);
      const userId = await createUser(tx);
      const young = await readSessionStartedAt(
        tx,
        await createSession(tx, userId, 7 * 24 * 3600 - 60),
      );
      const old = await readSessionStartedAt(
        tx,
        await createSession(tx, userId, 7 * 24 * 3600 + 60),
      );
      expect(isSessionTooOld(young!, now)).toBe(false);
      expect(isSessionTooOld(old!, now)).toBe(true);
    });
  });

  it("returns null for a session that does not exist", async () => {
    await inRolledBackTransaction(async (tx) => {
      expect(await readSessionStartedAt(tx, "5e5510a9-0000-4000-8000-0000000000ff")).toBeNull();
    });
  });
});
