import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

import { assertEmptyDatabase, seedVolume, type VolumeDb } from "./seed-volume.mts";
import { DEFAULT_VOLUME } from "./volume-data.mts";

const dialect = new PgDialect();

/**
 * A database that records the statements it is asked to run and answers the few questions the
 * seed asks (how many tasks, customers and users there are). The data itself is made in SQL, so
 * what can be checked without PostgreSQL is the order, the guard and the numbers in the SQL; the
 * volume test (`pnpm test:volume`) and the CI job check the data.
 */
function fakeDb(existing: { tasks?: number; customers?: number; technicians?: number } = {}) {
  const statements: string[] = [];
  const execute = vi.fn(async (query: SQL) => {
    const text = dialect.sqlToQuery(query).sql;
    statements.push(text);
    if (text.includes("group by status")) {
      return [{ status: "invoiced", total: 5 }];
    }
    if (text.includes("count(*)::int as total from public.tasks")) {
      return [{ total: existing.tasks ?? 0 }];
    }
    if (text.includes("count(*)::int as total from public.customers")) {
      return [{ total: existing.customers ?? 0 }];
    }
    if (text.includes("from public.profiles where role = 'technician'")) {
      return [{ total: existing.technicians ?? 0 }];
    }
    if (text.includes("from public.profiles where role = 'backoffice'")) {
      return [{ total: 0 }];
    }
    return [{ total: 3 }];
  });
  return { db: { execute } as unknown as VolumeDb, statements };
}

describe("assertEmptyDatabase", () => {
  it("refuses a database that already holds tasks, and says how many", async () => {
    const { db } = fakeDb({ tasks: 12 });
    await expect(assertEmptyDatabase(db)).rejects.toThrow(/already holds 12 tasks and 0 customers/);
  });

  it("refuses a database that already holds customers", async () => {
    const { db } = fakeDb({ customers: 4 });
    await expect(assertEmptyDatabase(db)).rejects.toThrow(/0 tasks and 4 customers/);
  });

  it("accepts an empty database", async () => {
    const { db } = fakeDb();
    await expect(assertEmptyDatabase(db)).resolves.toBeUndefined();
  });
});

describe("seedVolume", () => {
  it("writes nothing into a database that is not empty", async () => {
    const { db, statements } = fakeDb({ tasks: 1 });
    await expect(seedVolume(db)).rejects.toThrow(/Refusing to seed/);
    expect(statements.some((text) => /insert into/i.test(text))).toBe(false);
  });

  it("seeds in order: users, customers, plan, tasks, completions, audit log, statistics", async () => {
    const { db, statements } = fakeDb();
    const log = vi.fn();

    const summary = await seedVolume(db, DEFAULT_VOLUME, log);

    const order = [
      "select setseed",
      "insert into public.profiles",
      "insert into public.customers",
      "create temp table vt as",
      "insert into public.tasks",
      "insert into public.task_completions",
      "insert into public.audit_events",
      "insert into public.price_items",
      "insert into public.price_versions",
      "vacuum analyze public.tasks",
    ].map((marker) => statements.findIndex((text) => text.includes(marker)));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(log.mock.calls.map(([message]) => String(message).split(" (")[0])).toEqual([
      "users",
      "customers",
      "plan",
      "tasks and completions",
      "audit events",
      "price list",
      "vacuum analyze",
    ]);
    expect(summary.perStatus).toEqual({ invoiced: 5 });
  });

  it("puts the requested numbers in the SQL", async () => {
    const { db, statements } = fakeDb();
    await seedVolume(db, { ...DEFAULT_VOLUME, tasks: 1234, customers: 56 });
    const plan = statements.find((text) => text.includes("create temp table vt as"));
    expect(plan).toContain("generate_series(1, 1234)");
    const customers = statements.find((text) => text.includes("insert into public.customers"));
    expect(customers).toContain("generate_series(1, 56)");
  });

  it("adds only the users that are missing, so existing ones (the end-to-end users) count", async () => {
    const { db, statements } = fakeDb({ technicians: 2 });
    await seedVolume(db, { ...DEFAULT_VOLUME, technicians: 20 });
    const inserts = statements.filter((text) => text.includes("insert into public.profiles"));
    expect(inserts.some((text) => text.includes("generate_series(1, 18)"))).toBe(true);
    expect(inserts.some((text) => text.includes("generate_series(1, 3)"))).toBe(true);
  });

  it("adds no users when there are enough", async () => {
    const { db, statements } = fakeDb({ technicians: 25 });
    await seedVolume(db, { ...DEFAULT_VOLUME, technicians: 20, backoffice: 0 + 1 });
    const technicianInserts = statements.filter(
      (text) => text.includes("insert into public.profiles") && text.includes("'technician'"),
    );
    expect(technicianInserts).toEqual([]);
  });

  it("only writes audit rows of the retention period of the log (12 months)", async () => {
    const { db, statements } = fakeDb();
    await seedVolume(db);
    const audit = statements.filter((text) => text.includes("insert into public.audit_events"));
    expect(audit.length).toBeGreaterThan(5);
    expect(audit.every((text) => text.includes("interval '12 months'"))).toBe(true);
  });
});
