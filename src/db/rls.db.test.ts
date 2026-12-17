import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Row Level Security must be on for every table in `public` (ADR-0002, rule 2).
// Supabase exposes public tables through its API, so a forgotten table is a data leak.

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Start the local Supabase (`supabase start`) and set DATABASE_URL.",
  );
}

async function tablesWithoutRls(sql: postgres.Sql | postgres.TransactionSql): Promise<string[]> {
  const rows = await sql<{ table_name: string }[]>`
    select c.relname as table_name
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
      and not c.relrowsecurity
    order by c.relname
  `;
  return rows.map((row) => row.table_name);
}

class Rollback extends Error {}

describe("Row Level Security", () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(url!, { max: 1 });
  });

  afterAll(async () => {
    await sql.end();
  });

  it("is enabled on every table in the public schema", async () => {
    expect(await tablesWithoutRls(sql)).toEqual([]);
  });

  it("covers the tables the migrations created (the check is not vacuous)", async () => {
    const tables = await sql<{ table_name: string }[]>`
      select table_name from information_schema.tables
      where table_schema = 'public' and table_type = 'BASE TABLE'
    `;
    expect(tables.map((table) => table.table_name)).toEqual(
      expect.arrayContaining([
        "profiles",
        "customers",
        "tasks",
        "task_completions",
        "recovery_sessions",
        "auth_attempts",
        "audit_events",
      ]),
    );
  });

  it("detects a table without RLS (rolled back afterwards)", async () => {
    let found: string[] = [];
    let foundWithRls: string[] = [];

    await expect(
      sql.begin(async (tx) => {
        await tx`create table public.rls_check_without_rls (id int)`;
        found = await tablesWithoutRls(tx);

        await tx`alter table public.rls_check_without_rls enable row level security`;
        foundWithRls = await tablesWithoutRls(tx);

        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);

    expect(found).toContain("rls_check_without_rls");
    expect(foundWithRls).not.toContain("rls_check_without_rls");
    expect(await tablesWithoutRls(sql)).not.toContain("rls_check_without_rls");
  });
});

// `auth_attempts` (ADR-0005) holds e-mail and IP addresses of failed sign-ins. Only the server
// (Drizzle, as the database owner) may touch it: RLS is on and there is not one policy, so the
// public Supabase API (roles `anon` and `authenticated`) can neither read nor write it.
describe("auth_attempts", () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(url!, { max: 1 });
  });

  afterAll(async () => {
    await sql.end();
  });

  it("has Row Level Security on, and no policy at all", async () => {
    const [table] = await sql<{ rls: boolean }[]>`
      select relrowsecurity as rls from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'auth_attempts'
    `;
    expect(table?.rls).toBe(true);
    const policies = await sql`
      select policyname from pg_policies where schemaname = 'public' and tablename = 'auth_attempts'
    `;
    expect(policies).toHaveLength(0);
  });

  it.each(["anon", "authenticated"])(
    "shows nothing to, and accepts nothing from, the public API role %s (rolled back afterwards)",
    async (role) => {
      const roles = await sql`select 1 from pg_roles where rolname = ${role}`;
      expect(roles, `the role ${role} must exist (Supabase creates it)`).toHaveLength(1);

      const result: { seen: number | "denied"; insertCode?: string } = { seen: -1 };
      await expect(
        sql.begin(async (tx) => {
          // As the owner: one row that must stay invisible.
          await tx`insert into public.auth_attempts (kind, email, ip) values ('login', 'rls-check@example.com', '203.0.113.1')`;
          // Two literal statements: a role name cannot be a parameter, and nothing is built from text.
          await (role === "anon" ? tx`set local role anon` : tx`set local role authenticated`);
          try {
            await tx.savepoint(async (inner) => {
              result.seen = (await inner`select * from public.auth_attempts`).length;
            });
          } catch (error) {
            // Without the table privilege the read is refused outright; that is as good.
            expect((error as { code?: string }).code).toBe("42501");
            result.seen = "denied";
          }
          try {
            await tx.savepoint(async (inner) => {
              await inner`insert into public.auth_attempts (kind, email, ip) values ('login', 'x@example.com', '203.0.113.2')`;
            });
          } catch (error) {
            result.insertCode = (error as { code?: string }).code;
          }
          throw new Rollback();
        }),
      ).rejects.toBeInstanceOf(Rollback);

      expect(result.seen === 0 || result.seen === "denied").toBe(true);
      // 42501: new row violates row-level security policy, or permission denied.
      expect(result.insertCode).toBe("42501");
    },
  );
});
