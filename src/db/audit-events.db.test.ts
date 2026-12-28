import { readFileSync } from "node:fs";
import { join } from "node:path";

import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import * as schema from "@/db/schema";
import { insertCustomer } from "@/lib/customers/save";
import { resetAuditCleanup, recordAuditEvent, type AuditDb } from "@/lib/audit/record";
import { tryRecordLoginBlocked, tryRecordPasswordResetRefused } from "@/lib/audit/refused-once";
import { AUDIT_RETENTION_MONTHS } from "@/lib/audit/retention";

// The audit log (ADR-0007, issue #110) against the real database (local Supabase in CI): the table
// has no column for an IP address, the public API roles have no rights, the trigger makes the log
// append-only (also for the owner), the clean-up after 12 months works, an event and the change it
// belongs to stand or fall together, and every query of the README runs against the schema.
//
// The log cannot be emptied (that is the point), and the files of `pnpm test:db` run side by side
// on one database. So nothing is committed here except what the atomicity test needs, and that is
// not an audit row: every test that writes events runs in a transaction that is rolled back.
vi.mock("server-only", () => ({}));

// The clean-up runs after the response (`after()`) on its own connection (`getDb()`). Here `after`
// collects the work, and `getDb` hands out a connection of this test.
const cleanup = vi.hoisted(() => ({
  tasks: [] as (() => Promise<void> | void)[],
  db: undefined as unknown,
}));
vi.mock("next/server", () => ({
  after: (task: () => Promise<void> | void) => {
    cleanup.tasks.push(task);
  },
}));
vi.mock("@/db/client", () => ({ getDb: () => cleanup.db }));

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Start the local Supabase (`supabase start`) and set DATABASE_URL.",
  );
}

class Rollback extends Error {}

type Db = ReturnType<typeof drizzle<typeof schema>>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

let client: postgres.Sql;
let observerClient: postgres.Sql;
let db: Db;
// A second connection that sees only what is committed: it looks while `db` is in a transaction.
let observer: Db;
beforeAll(() => {
  client = postgres(url!, { max: 1, prepare: false });
  observerClient = postgres(url!, { max: 1, prepare: false });
  db = drizzle(client, { schema });
  observer = drizzle(observerClient, { schema });
  cleanup.db = observer;
});
afterAll(async () => {
  await client.end();
  await observerClient.end();
});
beforeEach(() => {
  resetAuditCleanup();
});

async function inRolledBackTransaction(work: (tx: Tx) => Promise<void>): Promise<void> {
  await expect(
    db.transaction(async (tx) => {
      await work(tx);
      throw new Rollback();
    }),
  ).rejects.toBeInstanceOf(Rollback);
}

/** The code of the Postgres error that `work` runs into, undone by a savepoint so the transaction goes on. */
async function codeOf(tx: Tx, work: (inner: Tx) => Promise<unknown>): Promise<string | undefined> {
  try {
    await tx.transaction(async (inner) => {
      await work(inner as unknown as Tx);
    });
  } catch (error) {
    const cause = (error as { cause?: { code?: string }; code?: string }).cause;
    return cause?.code ?? (error as { code?: string }).code;
  }
  return undefined;
}

const RESTRICT_VIOLATION = "23001";
const CHECK_VIOLATION = "23514";
const INSUFFICIENT_PRIVILEGE = "42501";

const actor = "11111111-1111-4111-8111-111111111111";
const object = "22222222-2222-4222-8222-222222222222";

async function insertRow(
  tx: Pick<Db, "execute">,
  fields: { action?: string; outcome?: string; occurredAgo?: string } = {},
): Promise<string> {
  const [row] = await tx.execute<{ id: string }>(sql`
    insert into public.audit_events (action, outcome, actor_id, occurred_at)
    values (${fields.action ?? "task_created"}, ${fields.outcome ?? "success"}, ${actor},
            now() - ${fields.occurredAgo ?? "0 seconds"}::interval)
    returning id
  `);
  return row!.id;
}

describe("the table audit_events", () => {
  it("has exactly the columns of ADR-0007, and no column for an IP address", async () => {
    const columns = await db.execute<{ column_name: string }>(sql`
      select column_name from information_schema.columns
      where table_schema = 'public' and table_name = 'audit_events'
      order by column_name
    `);
    const names = columns.map((column) => column.column_name);
    expect(names).toEqual([
      "action",
      "actor_id",
      "details",
      "id",
      "object_id",
      "object_type",
      "occurred_at",
      "outcome",
    ]);
    expect(names.some((name) => /ip|address|agent|mail/.test(name))).toBe(false);
  });

  it("has Row Level Security on, and no policy at all", async () => {
    const [table] = await db.execute<{ rls: boolean }>(sql`
      select relrowsecurity as rls from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'audit_events'
    `);
    expect(table?.rls).toBe(true);
    const policies = await db.execute(sql`
      select policyname from pg_policies where schemaname = 'public' and tablename = 'audit_events'
    `);
    expect(policies).toHaveLength(0);
  });

  it("has the three indexes of ADR-0007 and the one on action that the volume test asked for", async () => {
    const indexes = await db.execute<{ indexname: string }>(sql`
      select indexname from pg_indexes
      where schemaname = 'public' and tablename = 'audit_events' and indexname <> 'audit_events_pkey'
      order by indexname
    `);
    expect(indexes.map((row) => row.indexname)).toEqual([
      "audit_events_action_occurred_at_idx",
      "audit_events_actor_occurred_at_idx",
      "audit_events_object_occurred_at_idx",
      "audit_events_occurred_at_idx",
    ]);
  });

  it("sets the time with the clock of the database", async () => {
    await inRolledBackTransaction(async (tx) => {
      const id = await insertRow(tx);
      const [row] = await tx.execute<{ same: boolean }>(
        sql`select occurred_at = now() as same from public.audit_events where id = ${id}`,
      );
      expect(row?.same).toBe(true);
    });
  });

  it("refuses an unknown result, an empty action and details that are too large", async () => {
    await inRolledBackTransaction(async (tx) => {
      expect(await codeOf(tx, (inner) => insertRow(inner, { outcome: "maybe" }))).toBe(
        CHECK_VIOLATION,
      );
      expect(await codeOf(tx, (inner) => insertRow(inner, { action: "" }))).toBe(CHECK_VIOLATION);
      const big = JSON.stringify({ filler: "x".repeat(2500) });
      expect(
        await codeOf(tx, (inner) =>
          inner.execute(sql`
              insert into public.audit_events (action, outcome, details)
              values ('task_created', 'success', ${big}::jsonb)
            `),
        ),
      ).toBe(CHECK_VIOLATION);
    });
  });
});

describe("the Supabase API roles", () => {
  it.each(["anon", "authenticated", "service_role"])(
    "%s has no privilege at all on audit_events, and is refused (rolled back afterwards)",
    async (role) => {
      const privileges = await db.execute<{ privilege: string; allowed: boolean }>(sql`
        select p as privilege, has_table_privilege(${role}, 'public.audit_events', p) as allowed
        from unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) as p
      `);
      expect(privileges.filter((row) => row.allowed)).toEqual([]);

      const result: { select?: string; insert?: string } = {};
      await inRolledBackTransaction(async (tx) => {
        await insertRow(tx);
        // Two literal statements: a role name cannot be a parameter, and nothing is built from text.
        await (role === "anon"
          ? tx.execute(sql`set local role anon`)
          : role === "authenticated"
            ? tx.execute(sql`set local role authenticated`)
            : tx.execute(sql`set local role service_role`));
        result.select = await codeOf(tx, (inner) =>
          inner.execute(sql`select * from public.audit_events`),
        );
        result.insert = await codeOf(tx, (inner) =>
          inner.execute(
            sql`insert into public.audit_events (action, outcome) values ('x', 'success')`,
          ),
        );
      });
      expect(result).toEqual({ select: INSUFFICIENT_PRIVILEGE, insert: INSUFFICIENT_PRIVILEGE });
    },
  );
});

describe("the trigger: the log can only be added to", () => {
  it("refuses UPDATE, also by the owner of the table", async () => {
    await inRolledBackTransaction(async (tx) => {
      const id = await insertRow(tx);
      expect(
        await codeOf(tx, (inner) =>
          inner.execute(sql`update public.audit_events set outcome = 'failed' where id = ${id}`),
        ),
      ).toBe(RESTRICT_VIOLATION);
      // Not even a change that leaves the value as it is.
      expect(
        await codeOf(tx, (inner) =>
          inner.execute(sql`update public.audit_events set outcome = outcome where id = ${id}`),
        ),
      ).toBe(RESTRICT_VIOLATION);
      // Also an old row cannot be changed: only deleting is allowed once it is old.
      const oldId = await insertRow(tx, { occurredAgo: "400 days" });
      expect(
        await codeOf(tx, (inner) =>
          inner.execute(sql`update public.audit_events set outcome = 'failed' where id = ${oldId}`),
        ),
      ).toBe(RESTRICT_VIOLATION);
    });
  });

  it("refuses DELETE of a row younger than 90 days, including one of 89 days", async () => {
    await inRolledBackTransaction(async (tx) => {
      const young = await insertRow(tx);
      const almost = await insertRow(tx, { occurredAgo: "89 days" });
      for (const id of [young, almost]) {
        expect(
          await codeOf(tx, (inner) =>
            inner.execute(sql`delete from public.audit_events where id = ${id}`),
          ),
        ).toBe(RESTRICT_VIOLATION);
      }
      const rows = await tx.execute(
        sql`select 1 from public.audit_events where id in (${young}, ${almost})`,
      );
      expect(rows).toHaveLength(2);
    });
  });

  it("allows DELETE of a row older than 90 days (the clean-up)", async () => {
    await inRolledBackTransaction(async (tx) => {
      const old = await insertRow(tx, { occurredAgo: "91 days" });
      await tx.execute(sql`delete from public.audit_events where id = ${old}`);
      const rows = await tx.execute(sql`select 1 from public.audit_events where id = ${old}`);
      expect(rows).toHaveLength(0);
    });
  });

  it("refuses a DELETE that mixes old and young rows, and removes nothing of it", async () => {
    await inRolledBackTransaction(async (tx) => {
      const old = await insertRow(tx, { occurredAgo: "200 days" });
      const young = await insertRow(tx);
      expect(
        await codeOf(tx, (inner) =>
          inner.execute(sql`delete from public.audit_events where id in (${old}, ${young})`),
        ),
      ).toBe(RESTRICT_VIOLATION);
      const rows = await tx.execute(
        sql`select 1 from public.audit_events where id in (${old}, ${young})`,
      );
      expect(rows).toHaveLength(2);
    });
  });

  it("refuses TRUNCATE, also with CASCADE", async () => {
    await inRolledBackTransaction(async (tx) => {
      await insertRow(tx);
      expect(
        await codeOf(tx, (inner) => inner.execute(sql`truncate table public.audit_events`)),
      ).toBe(RESTRICT_VIOLATION);
      expect(
        await codeOf(tx, (inner) => inner.execute(sql`truncate table public.audit_events cascade`)),
      ).toBe(RESTRICT_VIOLATION);
    });
  });

  it("does not stop an insert", async () => {
    await inRolledBackTransaction(async (tx) => {
      expect(await insertRow(tx)).toMatch(/^[0-9a-f-]{36}$/);
    });
  });
});

describe("the clean-up after the retention period (recordAuditEvent)", () => {
  it("removes rows older than 12 months after the write, on its own connection, and keeps younger ones", async () => {
    expect(AUDIT_RETENTION_MONTHS).toBe(12);
    // Committed on purpose: the clean-up runs outside the transaction of the action, so it sees only
    // committed rows. Rows older than 90 days can be removed again by the test itself.
    const expired = await insertRow(observer, { occurredAgo: "13 months" });
    const justExpired = await insertRow(observer, { occurredAgo: "12 months 1 day" });
    const keptOld = await insertRow(observer, { occurredAgo: "11 months" });
    cleanup.tasks.length = 0;
    try {
      await inRolledBackTransaction(async (tx) => {
        await recordAuditEvent(tx as unknown as AuditDb, {
          action: "login_unblocked",
          outcome: "success",
          actorId: actor,
          objectId: object,
        });
        // Planned, not done: inside the transaction of the action nothing is deleted.
        expect(cleanup.tasks).toHaveLength(1);
        const during = await observer.execute<{ id: string }>(
          sql`select id from public.audit_events where id in (${expired}, ${justExpired})`,
        );
        expect(during).toHaveLength(2);
      });
      for (const task of cleanup.tasks.splice(0)) {
        await task();
      }
      const left = await observer.execute<{ id: string }>(sql`
        select id from public.audit_events where id in (${expired}, ${justExpired}, ${keptOld})
      `);
      expect(left.map((row) => row.id)).toEqual([keptOld]);
    } finally {
      await observer.execute(sql`delete from public.audit_events where id = ${keptOld}`);
    }
  });

  it("writes the event through the real function: values, object type and details as stored", async () => {
    await inRolledBackTransaction(async (tx) => {
      await recordAuditEvent(tx as unknown as AuditDb, {
        action: "hours_corrected",
        outcome: "success",
        actorId: actor,
        objectId: object,
        details: { from_minutes: 60, to_minutes: 90 },
      });
      const [row] = await tx.execute<{
        action: string;
        outcome: string;
        object_type: string;
        actor_id: string;
        object_id: string;
        details: unknown;
        fresh: boolean;
      }>(sql`
        select action, outcome, object_type, actor_id, object_id, details,
               occurred_at = now() as fresh
        from public.audit_events where action = 'hours_corrected' and object_id = ${object}
      `);
      expect(row).toEqual({
        action: "hours_corrected",
        outcome: "success",
        object_type: "task",
        actor_id: actor,
        object_id: object,
        details: { from_minutes: 60, to_minutes: 90 },
        fresh: true,
      });
    });
  });
});

describe("session_expired (ADR-0007 addition of 18/12/2026)", () => {
  it("stores the whole raw row with the profile as actor and object, and no personal data", async () => {
    await inRolledBackTransaction(async (tx) => {
      await recordAuditEvent(tx as unknown as AuditDb, {
        action: "session_expired",
        outcome: "refused",
        actorId: actor,
        objectId: actor,
      });
      // The raw row as the database holds it: every column, nothing selected by name.
      const rows = await tx.execute<{ raw: Record<string, unknown> }>(sql`
        select to_jsonb(e) as raw from public.audit_events e
        where action = 'session_expired' and actor_id = ${actor}
      `);
      expect(rows).toHaveLength(1);
      const { id, occurred_at, ...stored } = rows[0]!.raw;
      expect(typeof id).toBe("string");
      expect(typeof occurred_at).toBe("string");
      expect(stored).toEqual({
        actor_id: actor,
        action: "session_expired",
        outcome: "refused",
        object_type: "profile",
        object_id: actor,
        details: null,
      });
      // Nothing that identifies a person beyond the id: no address, name, session id or IP.
      expect(JSON.stringify(rows[0]!.raw)).not.toMatch(/@|session_id|\bip\b|email|name/i);
    });
  });

  it("refuses an outcome that the event does not have, and details that it does not allow", async () => {
    await inRolledBackTransaction(async (tx) => {
      const db = tx as unknown as AuditDb;
      await expect(
        // @ts-expect-error `session_expired` is only ever `refused`
        recordAuditEvent(db, {
          action: "session_expired",
          outcome: "success",
          actorId: actor,
          objectId: actor,
        }),
      ).rejects.toThrow(/not allowed/);
      await expect(
        recordAuditEvent(db, {
          action: "session_expired",
          outcome: "refused",
          actorId: actor,
          objectId: actor,
          // @ts-expect-error no details are allowed
          details: { email: "x@example.com" },
        }),
      ).rejects.toThrow(/details/);
    });
  });
});

describe("an event and the change it belongs to stand or fall together", () => {
  const email = "audit-atomicity@audit-test.example";
  const customerName = "Audit atomiciteit testklant";
  let profileId: string;

  beforeAll(async () => {
    // Committed on purpose: the transaction under test must roll back without taking its author with it.
    const [user] = await db.execute<{ id: string }>(
      sql`insert into auth.users (id, email) values (gen_random_uuid(), ${email}) returning id`,
    );
    profileId = user!.id;
    await db.execute(sql`
      insert into public.profiles (id, full_name, email, role, is_active, invite_pending)
      values (${profileId}, 'Audit Test', ${email}, 'backoffice', true, false)
    `);
  });

  afterAll(async () => {
    await db.execute(sql`delete from public.customers where name = ${customerName}`);
    await db.execute(sql`delete from public.profiles where id = ${profileId}`);
    await db.execute(sql`delete from auth.users where id = ${profileId}`);
  });

  async function customerCount(): Promise<number> {
    const rows = await observer.execute(
      sql`select 1 from public.customers where name = ${customerName}`,
    );
    return rows.length;
  }

  const customerInput = {
    name: customerName,
    street: null,
    postalCode: null,
    city: null,
    phone: null,
    email: null,
    notes: null,
    customerKind: null,
    enterpriseNumber: null,
    billingStreet: null,
    billingPostalCode: null,
    billingCity: null,
    packageCustomerNumber: null,
  };

  it("rolls the change back when the event does not follow the list", async () => {
    await expect(
      db.transaction(async (tx) => {
        await insertCustomer(tx, profileId, customerInput);
        expect(await customerCount()).toBe(0); // not visible outside the transaction yet
        await recordAuditEvent(tx as unknown as AuditDb, {
          action: "customer_created",
          outcome: "success",
          actorId: profileId,
          // A key that the event does not allow: the writer refuses.
          details: { email: "jan@voorbeeld.be" } as never,
        });
      }),
    ).rejects.toThrow(/Invalid audit event customer_created/);
    expect(await customerCount()).toBe(0);
  });

  it("rolls the change back when the database refuses the event", async () => {
    await expect(
      db.transaction(async (tx) => {
        await insertCustomer(tx, profileId, customerInput);
        await tx.execute(
          sql`insert into public.audit_events (action, outcome) values ('customer_created', 'bogus')`,
        );
      }),
    ).rejects.toThrow();
    expect(await customerCount()).toBe(0);
  });

  it("keeps both when everything works", async () => {
    let customerId = "";
    await expect(
      db.transaction(async (tx) => {
        customerId = await insertCustomer(tx, profileId, customerInput);
        await recordAuditEvent(tx as unknown as AuditDb, {
          action: "customer_created",
          outcome: "success",
          actorId: profileId,
          objectId: customerId,
        });
        const rows = await tx.execute(
          sql`select 1 from public.audit_events where object_id = ${customerId}`,
        );
        expect(rows).toHaveLength(1);
        throw new Rollback(); // do not leave an audit row behind: it could not be removed again
      }),
    ).rejects.toBeInstanceOf(Rollback);
    expect(await customerCount()).toBe(0);
    expect(
      (await observer.select().from(schema.customers).where(eq(schema.customers.id, customerId)))
        .length,
    ).toBe(0);
  });
});

describe("refusals by a limit are written once (tryRecordLoginBlocked, tryRecordPasswordResetRefused)", () => {
  // Rows that other tests committed (an end-to-end run on the same database) may exist already, so
  // these tests compare counts before and after instead of expecting an empty log.
  const countOf = async (tx: Tx, action: string, rule: string) => {
    const [row] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(schema.auditEvents)
      .where(
        sql`${schema.auditEvents.action} = ${action} and ${schema.auditEvents.details} ->> 'rule' = ${rule}`,
      );
    return row.n;
  };

  it("writes login_blocked once while a block lasts, and again for another rule", async () => {
    await inRolledBackTransaction(async (tx) => {
      const until = new Date(Date.now() + 10 * 60_000);
      const blocks = { accountAndIp: null, account: null, ip: until };
      const before = await countOf(tx, "login_blocked", "ip");
      await tryRecordLoginBlocked(tx as unknown as AuditDb & Pick<Db, "select">, blocks);
      const afterFirst = await countOf(tx, "login_blocked", "ip");
      await tryRecordLoginBlocked(tx as unknown as AuditDb & Pick<Db, "select">, blocks);
      await tryRecordLoginBlocked(tx as unknown as AuditDb & Pick<Db, "select">, blocks);
      expect(afterFirst).toBeGreaterThan(0);
      expect(afterFirst - before).toBeLessThanOrEqual(1);
      expect(await countOf(tx, "login_blocked", "ip")).toBe(afterFirst);

      const accountBefore = await countOf(tx, "login_blocked", "account");
      await tryRecordLoginBlocked(tx as unknown as AuditDb & Pick<Db, "select">, {
        accountAndIp: null,
        account: until,
        ip: null,
      });
      expect(await countOf(tx, "login_blocked", "account")).toBeGreaterThan(0);
      expect(await countOf(tx, "login_blocked", "account")).toBeLessThanOrEqual(accountBefore + 1);
    });
  });

  it("writes a refused password reset request once per hour per rule", async () => {
    await inRolledBackTransaction(async (tx) => {
      const typed = tx as unknown as AuditDb & Pick<Db, "select">;
      await tryRecordPasswordResetRefused(typed, "ip");
      const afterFirst = await countOf(tx, "password_reset_requested", "ip");
      await tryRecordPasswordResetRefused(typed, "ip");
      expect(afterFirst).toBeGreaterThan(0);
      expect(await countOf(tx, "password_reset_requested", "ip")).toBe(afterFirst);
    });
  });
});

describe("the queries of the README, 'Het auditlogboek raadplegen'", () => {
  const readme = readFileSync(join(process.cwd(), "README.md"), "utf8");
  const start = readme.indexOf("### Het auditlogboek raadplegen");
  const end = readme.indexOf("### Techniekers uitnodigen");
  const section = readme.slice(start, end);
  const queries = [...section.matchAll(/```sql\n([\s\S]*?)```/g)].map((match) => match[1]!.trim());
  const PLACEHOLDER = "00000000-0000-0000-0000-000000000000";

  it("finds the section and its queries (the check is not vacuous)", () => {
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    expect(queries.length).toBeGreaterThanOrEqual(6);
  });

  it("runs every query against the schema and finds the rows that were written for it", async () => {
    await inRolledBackTransaction(async (tx) => {
      const events: [string, string, string | null, string | null, string | null, string | null][] =
        [
          [
            "login_succeeded",
            "success",
            PLACEHOLDER,
            "profile",
            PLACEHOLDER,
            '{"role":"backoffice"}',
          ],
          ["login_failed", "refused", null, null, null, '{"reason":"invalid_credentials"}'],
          ["auth_ban_repaired", "success", null, "profile", PLACEHOLDER, '{"direction":"blocked"}'],
          ["session_expired", "refused", PLACEHOLDER, "profile", PLACEHOLDER, null],
          ["login_blocked", "refused", null, null, null, '{"rule":"ip"}'],
          [
            "task_created",
            "success",
            PLACEHOLDER,
            "task",
            PLACEHOLDER,
            '{"customer_created":false}',
          ],
          [
            "tasks_exported",
            "success",
            PLACEHOLDER,
            null,
            null,
            '{"from":"2026-11-01","to":"2026-11-30","scope":"completed","row_count":12}',
          ],
          [
            "access_denied",
            "refused",
            PLACEHOLDER,
            null,
            null,
            '{"required_role":"backoffice","operation":"tasks/export"}',
          ],
        ];
      for (const [action, outcome, actorId, objectType, objectId, details] of events) {
        await tx.execute(sql`
          insert into public.audit_events (action, outcome, actor_id, object_type, object_id, details)
          values (${action}, ${outcome}, ${actorId}, ${objectType}, ${objectId}, ${details}::jsonb)
        `);
      }

      for (const query of queries) {
        const rows = await tx.execute(sql.raw(query));
        if (!query.includes("-- kan leeg zijn")) {
          expect(rows.length, `this query returned nothing:\n${query}`).toBeGreaterThan(0);
        }
      }
    });
  });

  it("gives the placeholder queries only the rows of that id", async () => {
    await inRolledBackTransaction(async (tx) => {
      const other = "33333333-3333-4333-8333-333333333333";
      await tx.execute(sql`
        insert into public.audit_events (action, outcome, actor_id, object_type, object_id)
        values ('task_created', 'success', ${other}, 'task', ${other}),
               ('task_cancelled', 'success', ${PLACEHOLDER}, 'task', ${PLACEHOLDER})
      `);
      const history = queries.find((query) => query.includes("object_type = 'task'"))!;
      const rows = await tx.execute<{ action: string }>(sql.raw(history));
      expect(rows.map((row) => row.action)).toEqual(["task_cancelled"]);
    });
  });
});
