import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createDatabaseDeps } from "../../scripts/seed-backoffice.mjs";
import { profiles } from "./schema";

// Covers the database side of `pnpm seed:backoffice`. Everything runs in a transaction
// that is rolled back, so nothing stays behind.

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Start the local Supabase (`supabase start`) and set DATABASE_URL.",
  );
}

class Rollback extends Error {}

let client: postgres.Sql;

beforeAll(() => {
  client = postgres(url!, { max: 1 });
});

afterAll(async () => {
  await client.end();
});

/** Runs `work` with seed dependencies bound to a transaction that is always rolled back. */
async function withSeedDeps(
  work: (
    deps: ReturnType<typeof createDatabaseDeps>,
    authUserId: string,
    tx: Parameters<Parameters<ReturnType<typeof drizzle>["transaction"]>[0]>[0],
  ) => Promise<void>,
): Promise<void> {
  const db = drizzle(client, { schema: { profiles } });
  await expect(
    db.transaction(async (tx) => {
      const [user] = await tx.execute<{ id: string }>(sql`
        insert into auth.users (id, email) values (gen_random_uuid(), 'Seed.Check@Example.be')
        returning id
      `);
      await work(createDatabaseDeps(tx), user.id, tx);
      throw new Rollback();
    }),
  ).rejects.toBeInstanceOf(Rollback);
}

describe("seed script, database side", () => {
  it("accepts a migrated database", async () => {
    await withSeedDeps(async (deps) => {
      await expect(deps.checkDatabase()).resolves.toBeUndefined();
    });
  });

  it("finds an Auth user by e-mail, whatever the capitalisation", async () => {
    await withSeedDeps(async (deps, authUserId) => {
      expect(await deps.findAuthUser("seed.check@example.be")).toEqual({
        id: authUserId,
        invitedByApp: false,
      });
      expect((await deps.findAuthUser("SEED.CHECK@EXAMPLE.BE"))?.id).toBe(authUserId);
      expect(await deps.findAuthUser("other@example.be")).toBeNull();
    });
  });

  it("recognises the invited_by_app marker in app_metadata", async () => {
    await withSeedDeps(async (deps, authUserId, tx) => {
      await tx.execute(sql`
        update auth.users set raw_app_meta_data = '{"invited_by_app": true}'::jsonb
        where id = ${authUserId}
      `);
      expect((await deps.findAuthUser("seed.check@example.be"))?.invitedByApp).toBe(true);
    });
  });

  it("creates a backoffice profile for an existing Auth user, and is idempotent", async () => {
    await withSeedDeps(async (deps, authUserId) => {
      const input = {
        id: authUserId,
        email: "seed.check@example.be",
        fullName: "Seed Check",
        role: "backoffice" as const,
      };

      expect(await deps.ensureProfile(input)).toEqual({
        created: true,
        role: "backoffice",
        isActive: true,
        invitePending: false,
      });
      expect(await deps.ensureProfile(input)).toEqual({
        created: false,
        role: "backoffice",
        isActive: true,
        invitePending: false,
      });
    });
  });

  it("creates an active technician profile without pending invitation, and is idempotent", async () => {
    await withSeedDeps(async (deps, authUserId, tx) => {
      const input = {
        id: authUserId,
        email: "seed.check@example.be",
        fullName: "Seed Check",
        role: "technician" as const,
      };

      expect(await deps.ensureProfile(input)).toEqual({
        created: true,
        role: "technician",
        isActive: true,
        invitePending: false,
      });
      expect(await deps.ensureProfile(input)).toMatchObject({ created: false, role: "technician" });
      const rows = await tx
        .select({ invitePending: profiles.invitePending, isActive: profiles.isActive })
        .from(profiles)
        .where(eq(profiles.id, authUserId));
      expect(rows).toEqual([{ invitePending: false, isActive: true }]);
    });
  });

  it("creates a pending profile for a recovered account and completes the invitation on request", async () => {
    await withSeedDeps(async (deps, authUserId, tx) => {
      const input = {
        id: authUserId,
        email: "seed.check@example.be",
        fullName: "Seed Check",
        role: "technician" as const,
        resetPassword: false,
      };
      expect(await deps.ensureProfile({ ...input, invitePending: true })).toEqual({
        created: true,
        role: "technician",
        isActive: true,
        invitePending: true,
      });
      // An existing profile is reported as it is, whatever the input says.
      expect(await deps.ensureProfile({ ...input, invitePending: false })).toMatchObject({
        created: false,
        invitePending: true,
      });

      await deps.completeInvite(authUserId);
      const rows = await tx
        .select({ invitePending: profiles.invitePending, isActive: profiles.isActive })
        .from(profiles)
        .where(eq(profiles.id, authUserId));
      expect(rows).toEqual([{ invitePending: false, isActive: true }]);
    });
  });
});
