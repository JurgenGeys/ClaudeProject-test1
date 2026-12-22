import { readFileSync } from "node:fs";

import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";

// The migration that makes the estimated duration required (BT-K01, decision K-K6) on tasks that
// have none yet. It runs on a temporary table named `tasks`, which hides `public.tasks` inside this
// transaction: the real table is not altered or locked, and everything is rolled back.
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
afterAll(() => sql.end());

const statements = readFileSync(
  new URL("../../drizzle/0012_tasks_estimated_minutes_required.sql", import.meta.url),
  "utf8",
).split("--> statement-breakpoint");

class Rollback extends Error {}

describe("migration 0012: the estimated duration becomes required", () => {
  it("US-01 AC-6: gives existing tasks without a duration 45 minutes and keeps the others", async () => {
    await sql
      .begin(async (tx) => {
        await tx`create temporary table tasks (id integer primary key, estimated_minutes integer)`;
        await tx`insert into tasks values (1, null), (2, 15), (3, 480)`;

        for (const statement of statements) {
          await tx.unsafe(statement);
        }
        await tx`insert into tasks (id) values (4)`;

        const rows = await tx`select estimated_minutes from tasks order by id`;
        expect(rows.map((row) => row.estimated_minutes)).toEqual([45, 15, 480, 45]);
        await expect(
          tx.savepoint((inner) => inner`insert into tasks values (5, null)`),
        ).rejects.toMatchObject({ code: "23502" });
        throw new Rollback();
      })
      .catch((error: unknown) => {
        if (!(error instanceof Rollback)) throw error;
      });
  });
});
