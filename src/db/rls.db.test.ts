import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Row Level Security must be on for every table in `public` (ADR-0002, rule 2).
// Supabase exposes public tables through its API, so a forgotten table is a data leak.
// The same goes for views: a view runs with the rights of its owner (who bypasses RLS) unless it
// is made with `security_invoker = true`, so a plain view in `public` shows every row of the
// tables behind it to `anon` and `authenticated`. A materialized view cannot be made safe that
// way at all (it stores the rows and has no RLS), so it may not live in `public` either.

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

/**
 * Views in `public` that bypass RLS: ordinary views without `security_invoker` (`relkind` v) and
 * every materialized view (m). `option_value::boolean` reads the setting the way Postgres does
 * (`true`, `on`, `1`, `yes`).
 */
async function viewsBypassingRls(sql: postgres.Sql | postgres.TransactionSql): Promise<string[]> {
  const rows = await sql<{ view_name: string }[]>`
    select c.relname as view_name
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and (
        c.relkind = 'm'
        or (
          c.relkind = 'v'
          and not coalesce(
            (select o.option_value::boolean
             from pg_options_to_table(c.reloptions) o
             where o.option_name = 'security_invoker'),
            false
          )
        )
      )
    order by c.relname
  `;
  return rows.map((row) => row.view_name);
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
        "depot",
        "technician_day_starts",
        "price_items",
        "price_versions",
        "invoice_proposals",
        "invoice_proposal_tasks",
        "invoice_proposal_versions",
        "invoice_lines",
        "invoice_proposal_events",
        "invoice_exports",
        "invoice_export_items",
        "invoicing_runs",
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

describe("Views in the public schema (issue #44)", () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(url!, { max: 1 });
  });

  afterAll(async () => {
    await sql.end();
  });

  it("all use security_invoker, so Row Level Security of the tables behind them applies", async () => {
    expect(await viewsBypassingRls(sql)).toEqual([]);
  });

  it("detects a view without security_invoker, and accepts it once it has the option (rolled back afterwards)", async () => {
    const found: Record<string, string[]> = {};

    await expect(
      sql.begin(async (tx) => {
        await tx`create view public.rls_check_view as select 1 as id`;
        found.plain = await viewsBypassingRls(tx);

        await tx`alter view public.rls_check_view set (security_invoker = true)`;
        found.invoker = await viewsBypassingRls(tx);

        await tx`alter view public.rls_check_view set (security_invoker = false)`;
        found.explicitlyOff = await viewsBypassingRls(tx);

        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);

    expect(found.plain).toContain("rls_check_view");
    expect(found.invoker).not.toContain("rls_check_view");
    expect(found.explicitlyOff).toContain("rls_check_view");
    expect(await viewsBypassingRls(sql)).not.toContain("rls_check_view");
  });

  it("detects a materialized view, which has no security_invoker (rolled back afterwards)", async () => {
    let found: string[] = [];

    await expect(
      sql.begin(async (tx) => {
        await tx`create materialized view public.rls_check_matview as select 1 as id`;
        found = await viewsBypassingRls(tx);
        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);

    expect(found).toContain("rls_check_matview");
    expect(await viewsBypassingRls(sql)).not.toContain("rls_check_matview");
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
