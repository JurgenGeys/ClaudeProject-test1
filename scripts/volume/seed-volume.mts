/**
 * The volume seed: made-up data in the size of a busy KMO client, for the volume tests
 * (`pnpm test:volume`, `pnpm test:e2e:volume`; docs/quality/performance-2026-12.md).
 *
 *   pnpm volume:seed                       10 years, 250 000 tasks, 3 000 customers, 20 technicians
 *   pnpm volume:seed -- --tasks=5000       a small run for trying things out
 *
 * LOCAL OR CI DATABASES ONLY. It refuses every `DATABASE_URL` that is not 127.0.0.1 or localhost,
 * and every database that already holds tasks or customers (start from a fresh database, for
 * example `supabase db reset` followed by `pnpm db:migrate`). The audit log cannot be emptied
 * (append-only trigger), which is another reason to only ever seed a throwaway database.
 *
 * It runs in the database with `generate_series` and `INSERT ... SELECT`, so 250 000 tasks take
 * seconds, not minutes. The random numbers are seeded (`setseed`), so two runs give the same
 * shape of data; ids and moments differ because they depend on the clock and on `gen_random_uuid`.
 * The dates are relative to today: the last two weeks hold planned work, the rest is history.
 *
 * The shape follows what a client with 20 technicians does: about 25 000 tasks a year (roughly
 * five per technician per working day), on workdays only, a few big customers and a long tail of
 * small ones, 94 % of old tasks invoiced and 5 % cancelled, 8 % of the completions with corrected
 * hours, and an audit log of the last 12 months (the retention of ADR-0007) with the events that
 * the application writes for those tasks plus sign-ins.
 *
 * Needs `DATABASE_URL` (from the environment or `.env.local`) and the migrations. Plain Node, no
 * Next.js: database access through Drizzle, like `scripts/seed-backoffice.mts`.
 */
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { sql } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { AUDIT_RETENTION_MONTHS } from "../../src/lib/audit/retention.ts";
import { assertLocalDatabase } from "../../src/lib/supabase/local-only.ts";

import {
  BUSINESS_PREFIXES,
  CANCELLATION_REASONS,
  CITIES,
  COMPLETION_NOTES,
  CORRECTION_REASONS,
  DEFAULT_VOLUME,
  FIRST_NAMES,
  INSTRUCTION_PARTS,
  parseVolumeArgs,
  STREETS,
  SURNAMES,
  sqlTextArray,
  type VolumeOptions,
} from "./volume-data.mts";

export type VolumeDb = PostgresJsDatabase<Record<string, never>>;

export type VolumeSummary = {
  customers: number;
  tasks: number;
  completions: number;
  auditEvents: number;
  perStatus: Record<string, number>;
};

/** Emails end in `.example` (RFC 2606): they can never be a real mailbox. */
const EMAIL_DOMAIN = "volume.example";

/** Runs one statement of plain SQL (no parameters; the numbers in it are validated integers). */
async function run(db: VolumeDb, statement: string): Promise<void> {
  await db.execute(sql.raw(statement));
}

async function count(db: VolumeDb, table: string): Promise<number> {
  const rows = await db.execute<{ total: number }>(
    sql.raw(`select count(*)::int as total from ${table}`),
  );
  return rows[0]?.total ?? 0;
}

/** Refuses a database that already has tasks or customers: the seed is for a fresh database. */
export async function assertEmptyDatabase(db: VolumeDb): Promise<void> {
  const [tasks, customers] = [await count(db, "public.tasks"), await count(db, "public.customers")];
  if (tasks > 0 || customers > 0) {
    throw new Error(
      `Refusing to seed: the database already holds ${tasks} tasks and ${customers} customers. ` +
        "Start from a fresh database (`supabase db reset`, then `pnpm db:migrate`).",
    );
  }
}

/** Adds users until there are `wanted` of the role; existing ones (e.g. the e2e users) count. */
async function topUpUsers(
  db: VolumeDb,
  role: "technician" | "backoffice",
  wanted: number,
): Promise<void> {
  const prefix = role === "technician" ? "tech" : "office";
  const existing = await db.execute<{ total: number }>(
    sql.raw(`select count(*)::int as total from public.profiles where role = '${role}'`),
  );
  const missing = wanted - (existing[0]?.total ?? 0);
  if (missing <= 0) {
    return;
  }
  const first = sqlTextArray(FIRST_NAMES);
  const last = sqlTextArray(SURNAMES);
  await run(
    db,
    `
    with new_users as (
      select n,
        gen_random_uuid() as id,
        '${prefix}-' || lpad(n::text, 2, '0') || '@${EMAIL_DOMAIN}' as email,
        (${first})[1 + (n * 7) % ${FIRST_NAMES.length}] || ' ' || (${last})[1 + (n * 11) % ${SURNAMES.length}] as full_name
      from generate_series(1, ${missing}) n
    ), auth_rows as (
      insert into auth.users (id, email) select id, email from new_users
    )
    insert into public.profiles (id, full_name, email, role, created_at)
    select id, full_name, 'volume-' || email, '${role}', now() - interval '${DEFAULT_VOLUME.years} years'
    from new_users
  `,
  );
}

async function insertCustomers(db: VolumeDb, options: VolumeOptions): Promise<void> {
  const cities = CITIES.map(([city]) => city);
  const postcodes = CITIES.map(([, code]) => code);
  await run(
    db,
    `
    insert into public.customers (name, street, postal_code, city, phone, email, notes, created_at, created_by, updated_at)
    select
      name, street, postal_code, city, phone, email, notes, created_at, created_by, created_at
    from (
      select
        (${sqlTextArray(BUSINESS_PREFIXES)})[1 + (g * 7) % ${BUSINESS_PREFIXES.length}] || ' ' ||
          (${sqlTextArray(SURNAMES)})[1 + (g * 13) % ${SURNAMES.length}] ||
          case when g % 3 = 0 then ' ' || (${sqlTextArray(cities)})[1 + (g * 5) % ${cities.length}] else '' end as name,
        (${sqlTextArray(STREETS)})[1 + (g * 3) % ${STREETS.length}] || ' ' || (1 + (g * 17) % 199) as street,
        (${sqlTextArray(postcodes)})[1 + (g * 5) % ${postcodes.length}] as postal_code,
        (${sqlTextArray(cities)})[1 + (g * 5) % ${cities.length}] as city,
        case g % 10
          when 0 then null
          when 1 then '014' || lpad(((g * 37) % 1000000)::text, 6, '0')
          when 2 then '014 ' || lpad(((g * 37) % 100)::text, 2, '0') || ' ' || lpad(((g * 53) % 100)::text, 2, '0') || ' ' || lpad(((g * 71) % 100)::text, 2, '0')
          else '04' || (70 + g % 30) || ' ' || lpad(((g * 37) % 100)::text, 2, '0') || ' ' || lpad(((g * 53) % 100)::text, 2, '0') || ' ' || lpad(((g * 71) % 100)::text, 2, '0')
        end as phone,
        case when g % 4 = 0 then null else 'klant' || g || '@${EMAIL_DOMAIN}' end as email,
        case when g % 15 = 0 then 'Sleutel ligt bij de buren.' else null end as notes,
        now() - make_interval(days => (random() * ${options.years * 365})::int) as created_at,
        (select id from public.profiles where role = 'backoffice' order by id limit 1) as created_by
      from generate_series(1, ${options.customers}) g
    ) c
    order by created_at
  `,
  );
}

/**
 * Builds the plan of every task in a temporary table: one row per task with everything decided
 * (status from the age of the task, assignee, customer, times, completion and correction).
 */
async function planTasks(db: VolumeDb, options: VolumeOptions): Promise<void> {
  const span = options.years * 365 + 14;
  const pick = (values: readonly string[], expression: string) =>
    `(${sqlTextArray(values)})[1 + floor(${expression} * ${values.length})::int]`;
  await run(
    db,
    `
    create temp table vt as
    with raw as materialized (
      select n,
        gen_random_uuid() as id,
        current_date + 14 - floor(${span} * power(random(), 0.9))::int as raw_date,
        random() as r_status,
        1 + floor(${options.technicians} * power(random(), 1.3))::int as tech_idx,
        1 + floor(${options.customers} * power(random(), 1.8))::int as cust_idx,
        1 + floor(${options.backoffice} * random())::int as office_idx,
        1 + floor(${options.backoffice} * random())::int as office_idx2,
        random() as r_type,
        make_interval(mins => 30 * floor(random() * 20)::int) + time '07:00' as start_time,
        case when random() < 0.3 then 45 else 15 * (2 + floor(random() * 15)::int) end as estimated_minutes,
        15 * (2 + floor(random() * 30)::int) as worked_minutes,
        random() < 0.08 as is_corrected,
        random() < 0.5 as keeps_assignee,
        random() as r_a, random() as r_b, random() as r_c, random() as r_d, random() as r_e
      from generate_series(1, ${options.tasks}) n
    ), dated as materialized (
      select *,
        case extract(isodow from raw_date)::int when 6 then raw_date - 1 when 7 then raw_date - 2 else raw_date end as sdate
      from raw
    ), aged as materialized (
      select *, (current_date - sdate) as age from dated
    ), statused as materialized (
      select *,
        (case
          when age > 60 then
            case when r_status < 0.945 then 'invoiced' when r_status < 0.9455 then 'completed'
                 when r_status < 0.9995 then 'cancelled' else 'assigned' end
          when age > 7 then
            case when r_status < 0.70 then 'invoiced' when r_status < 0.92 then 'completed'
                 when r_status < 0.975 then 'cancelled' when r_status < 0.9755 then 'picked_up' else 'assigned' end
          when age > 0 then
            case when r_status < 0.15 then 'invoiced' when r_status < 0.75 then 'completed'
                 when r_status < 0.80 then 'cancelled' when r_status < 0.85 then 'picked_up' else 'assigned' end
          when age = 0 then
            case when r_status < 0.30 then 'completed' when r_status < 0.45 then 'picked_up'
                 when r_status < 0.47 then 'cancelled' when r_status < 0.52 then 'open' else 'assigned' end
          else
            case when r_status < 0.25 then 'open' when r_status < 0.29 then 'cancelled' else 'assigned' end
        end)::public.task_status as status,
        (sdate + start_time) at time zone 'Europe/Brussels' as sts
      from aged
    ), timed as materialized (
      select *,
        least(now() - interval '1 hour', sts - make_interval(days => 1 + floor(r_a * 14)::int, mins => floor(r_b * 600)::int)) as created_at,
        least(now() - interval '5 minutes', sts - make_interval(mins => floor(r_c * 40)::int)) as picked_up_candidate
      from statused
    )
    select
      n, id, sdate, start_time, estimated_minutes, status, tech_idx, cust_idx, office_idx, office_idx2,
      worked_minutes, is_corrected, created_at,
      (case when r_type < 0.45 then 'maintenance' when r_type < 0.75 then 'repair' else 'inspection' end)::public.work_type as work_type,
      ${pick(INSTRUCTION_PARTS, "r_d")} || case when r_e < 0.4 then ' ' || ${pick(INSTRUCTION_PARTS, "r_e")} else '' end ||
        case when r_e < 0.1 then repeat(' Zie ook de opmerkingen van het vorige bezoek.', 6) else '' end as instructions,
      (status <> 'open' and (status <> 'cancelled' or keeps_assignee)) as has_assignee,
      case when status in ('picked_up', 'completed', 'invoiced') then picked_up_candidate end as picked_up_at,
      case when status in ('completed', 'invoiced')
        then greatest(picked_up_candidate, least(now() - interval '1 minute', sts + make_interval(mins => worked_minutes + floor(r_c * 30)::int)))
      end as completed_at,
      case when status = 'cancelled'
        then created_at + r_b * (least(now(), sts) - created_at)
      end as cancelled_at,
      r_a, r_b, r_c, r_d
    from timed
  `,
  );
  // Second step: the moments that depend on the completion.
  await run(
    db,
    `alter table vt add column invoiced_at timestamptz, add column corrected_at timestamptz`,
  );
  await run(
    db,
    `
    update vt set
      invoiced_at = case when status = 'invoiced'
        then least(now() - interval '1 second', completed_at + make_interval(days => 1 + floor(r_a * 30)::int)) end,
      corrected_at = case when is_corrected and status in ('completed', 'invoiced')
        then least(now() - interval '30 seconds', completed_at + make_interval(days => 1 + floor(r_b * 10)::int)) end
  `,
  );
}

async function insertTasksAndCompletions(db: VolumeDb): Promise<void> {
  // Ordered by planned day, so the task numbers (identity) follow the calendar like real ones.
  await run(
    db,
    `
    create temp table vc as
      select row_number() over (order by id) as rn, id, street, postal_code, city from public.customers;
    create temp table vtech as
      select row_number() over (order by id) as rn, id from public.profiles where role = 'technician';
    create temp table voffice as
      select row_number() over (order by id) as rn, id from public.profiles where role = 'backoffice';
  `,
  );
  await run(
    db,
    `
    insert into public.tasks (
      id, customer_id, location_street, location_postal_code, location_city, work_type, instructions,
      scheduled_date, start_time, estimated_minutes, assignee_id, status, picked_up_at,
      invoiced_at, invoiced_by, cancelled_at, cancelled_by, cancellation_reason,
      created_at, created_by, updated_at, updated_by)
    select
      vt.id, c.id, c.street, c.postal_code, c.city, vt.work_type, vt.instructions,
      vt.sdate, vt.start_time, vt.estimated_minutes,
      case when vt.has_assignee then t.id end, vt.status, vt.picked_up_at,
      vt.invoiced_at, case when vt.status = 'invoiced' then o2.id end,
      vt.cancelled_at, case when vt.status = 'cancelled' then o.id end,
      case when vt.status = 'cancelled' then (${sqlTextArray(CANCELLATION_REASONS)})[1 + floor(vt.r_d * ${CANCELLATION_REASONS.length})::int] end,
      vt.created_at, o.id,
      greatest(vt.created_at, vt.picked_up_at, vt.completed_at, vt.invoiced_at, vt.cancelled_at, vt.corrected_at),
      coalesce(case when vt.status = 'invoiced' then o2.id end, case when vt.status = 'cancelled' then o.id end,
               case when vt.has_assignee then t.id end, o.id)
    from vt
    join vc c on c.rn = vt.cust_idx
    join voffice o on o.rn = vt.office_idx
    join voffice o2 on o2.rn = vt.office_idx2
    left join vtech t on t.rn = vt.tech_idx
    order by vt.sdate, vt.start_time, vt.n
  `,
  );
  await run(
    db,
    `
    insert into public.task_completions (
      task_id, worked_minutes, notes, completed_by, completed_at,
      corrected_minutes, correction_reason, corrected_by, corrected_at)
    select
      vt.id, vt.worked_minutes,
      case when vt.r_d < 0.3 then (${sqlTextArray(COMPLETION_NOTES)})[1 + floor(vt.r_c * ${COMPLETION_NOTES.length})::int] end,
      t.id, vt.completed_at,
      case when vt.is_corrected then 15 * (2 + floor(vt.r_a * 30)::int) end,
      case when vt.is_corrected then (${sqlTextArray(CORRECTION_REASONS)})[1 + floor(vt.r_b * ${CORRECTION_REASONS.length})::int] end,
      case when vt.is_corrected then o2.id end,
      vt.corrected_at
    from vt
    join vtech t on t.rn = vt.tech_idx
    join voffice o2 on o2.rn = vt.office_idx2
    where vt.status in ('completed', 'invoiced')
  `,
  );
}

/**
 * The audit log of the last `AUDIT_RETENTION_MONTHS` months (older rows are cleaned up by the
 * application): the events that the actions on the seeded tasks write, plus sign-ins, a few
 * failed ones, customer changes and exports. `details` follows `src/lib/audit/events.ts`.
 */
async function insertAuditEvents(db: VolumeDb): Promise<void> {
  const cutoff = `(now() - interval '${AUDIT_RETENTION_MONTHS} months')`;
  const eventsOfTasks = (
    action: string,
    when: string,
    actor: string,
    details: string,
    filter: string,
  ) => `
    insert into public.audit_events (occurred_at, actor_id, action, outcome, object_type, object_id, details)
    select ${when}, ${actor}, '${action}', 'success', 'task', t.id, ${details}
    from public.tasks t
    left join public.task_completions c on c.task_id = t.id
    where ${filter} and ${when} > ${cutoff}`;
  const statements = [
    eventsOfTasks(
      "task_created",
      "t.created_at",
      "t.created_by",
      `'{"customer_created":false}'::jsonb`,
      "true",
    ),
    eventsOfTasks(
      "task_updated",
      "t.created_at + interval '2 hours'",
      "t.created_by",
      `'{"changed_fields":["scheduled_date","start_time"]}'::jsonb`,
      "t.number % 8 = 0",
    ),
    eventsOfTasks(
      "task_completed",
      "c.completed_at",
      "c.completed_by",
      `jsonb_build_object('worked_minutes', c.worked_minutes)`,
      "c.id is not null",
    ),
    eventsOfTasks(
      "hours_corrected",
      "c.corrected_at",
      "c.corrected_by",
      `jsonb_build_object('from_minutes', c.worked_minutes, 'to_minutes', c.corrected_minutes)`,
      "c.corrected_at is not null",
    ),
    eventsOfTasks(
      "task_invoiced",
      "t.invoiced_at",
      "t.invoiced_by",
      "null",
      "t.invoiced_at is not null",
    ),
    eventsOfTasks(
      "task_cancelled",
      "t.cancelled_at",
      "t.cancelled_by",
      `'{"from_status":"assigned","to_status":"cancelled"}'::jsonb`,
      "t.cancelled_at is not null",
    ),
    // Sign-ins: every user on most working days, over the last 12 months.
    `
    insert into public.audit_events (occurred_at, actor_id, action, outcome, object_type, object_id, details)
    select d + make_interval(hours => 6 + floor(random() * 4)::int, mins => floor(random() * 60)::int),
      p.id, 'login_succeeded', 'success', 'profile', p.id, jsonb_build_object('role', p.role)
    from generate_series(${cutoff}::date, current_date, interval '1 day') d
    cross join public.profiles p
    where extract(isodow from d) < 6 and random() < 0.9`,
    // Failed sign-ins: a few every week, no actor (the log never holds who typed what).
    `
    insert into public.audit_events (occurred_at, actor_id, action, outcome, details)
    select ${cutoff} + random() * (now() - (${cutoff})), null, 'login_failed', 'refused', '{"reason":"invalid_credentials"}'::jsonb
    from generate_series(1, 400)`,
    // Exports: two a month by the office, with the row count of that period.
    `
    insert into public.audit_events (occurred_at, actor_id, action, outcome, details)
    select d + interval '10 hours', (select id from public.profiles where role = 'backoffice' order by id limit 1),
      'tasks_exported', 'success',
      jsonb_build_object('from', to_char(d - interval '1 month', 'YYYY-MM-DD'), 'to', to_char(d - interval '1 day', 'YYYY-MM-DD'), 'scope', 'all', 'row_count', 1800 + (extract(day from d)::int * 7))
    from generate_series(date_trunc('month', ${cutoff})::date + 31, current_date, interval '14 days') d`,
    // Customers created or changed by the office.
    `
    insert into public.audit_events (occurred_at, actor_id, action, outcome, object_type, object_id, details)
    select c.created_at, c.created_by, 'customer_created', 'success', 'customer', c.id, null
    from public.customers c where c.created_at > ${cutoff}`,
    `
    insert into public.audit_events (occurred_at, actor_id, action, outcome, object_type, object_id, details)
    select c.created_at + interval '3 days', c.created_by, 'customer_updated', 'success', 'customer', c.id, '{"changed_fields":["phone"]}'::jsonb
    from public.customers c where c.created_at + interval '3 days' > ${cutoff} and c.created_at + interval '3 days' < now() and left(c.id::text, 1) < '4'`,
  ];
  for (const statement of statements) {
    await run(db, statement);
  }
}

/**
 * A price list as a busy installer has one: 500 materials, each with 6 prices over the years, and
 * the hourly rate. Prices are never removed (append-only trigger).
 */
async function insertPriceList(db: VolumeDb): Promise<void> {
  const office = `(select id from public.profiles where role = 'backoffice' order by id limit 1)`;
  await run(
    db,
    `
    insert into public.price_items (kind, description, unit, article_code, is_active, created_by)
    select 'material', 'Materiaal ' || lpad(g::text, 4, '0'),
      (array['piece', 'meter', 'kilogram'])[1 + g % 3]::public.unit,
      'ART-' || g, g % 10 <> 0, ${office}
    from generate_series(1, 500) g
  `,
  );
  await run(
    db,
    `
    insert into public.price_versions (price_item_id, valid_from, unit_price_cents, created_by)
    select i.id, current_date - (y * 365), 1000 + y * 25, ${office}
    from public.price_items i cross join generate_series(0, 5) y
  `,
  );
}

/** Counts what was written, for the summary and for the tests of the seed. */
export async function summarize(db: VolumeDb): Promise<VolumeSummary> {
  const perStatus = await db.execute<{ status: string; total: number }>(
    sql.raw(
      `select status::text as status, count(*)::int as total from public.tasks group by status`,
    ),
  );
  return {
    customers: await count(db, "public.customers"),
    tasks: await count(db, "public.tasks"),
    completions: await count(db, "public.task_completions"),
    auditEvents: await count(db, "public.audit_events"),
    perStatus: Object.fromEntries(perStatus.map((row) => [row.status, row.total])),
  };
}

/**
 * Seeds the database (see the top of this file). The caller has checked that the database is a
 * local one (`assertLocalDatabase`); this function only checks that it is empty. The connection
 * must be a single one (`max: 1`): the temporary tables and `setseed` live in one session.
 */
export async function seedVolume(
  db: VolumeDb,
  options: VolumeOptions = DEFAULT_VOLUME,
  log: (message: string) => void = () => {},
): Promise<VolumeSummary> {
  await assertEmptyDatabase(db);
  const started = Date.now();
  const step = async (name: string, work: () => Promise<void>) => {
    await work();
    log(`${name} (${((Date.now() - started) / 1000).toFixed(1)} s)`);
  };

  await run(db, "select setseed(0.2026)");
  await step("users", async () => {
    await topUpUsers(db, "backoffice", options.backoffice);
    await topUpUsers(db, "technician", options.technicians);
  });
  await step("customers", () => insertCustomers(db, options));
  await step("plan", () => planTasks(db, options));
  await step("tasks and completions", () => insertTasksAndCompletions(db));
  await step("audit events", () => insertAuditEvents(db));
  await step("price list", () => insertPriceList(db));
  await run(db, "drop table vt, vc, vtech, voffice");
  // Fresh statistics and a visibility map, as autovacuum would give a real database in time.
  await step("vacuum analyze", async () => {
    for (const table of [
      "customers",
      "profiles",
      "tasks",
      "task_completions",
      "audit_events",
      "price_items",
      "price_versions",
    ]) {
      await run(db, `vacuum analyze public.${table}`);
    }
  });
  return summarize(db);
}

async function main(): Promise<void> {
  if (existsSync(".env.local")) {
    process.loadEnvFile(".env.local");
  }
  const options = parseVolumeArgs(process.argv.slice(2).filter((argument) => argument !== "--"));
  assertLocalDatabase(process.env);
  const client = postgres(process.env.DATABASE_URL as string, { max: 1, prepare: false });
  try {
    const summary = await seedVolume(drizzle(client), options, (message) => console.log(message));
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    await client.end();
  }
}

// Only run when started directly (`node scripts/volume/seed-volume.mts`), not when imported.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
