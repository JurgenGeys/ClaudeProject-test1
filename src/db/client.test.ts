import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// `server-only` throws when imported outside a server bundle; stub it for unit tests.
vi.mock("server-only", () => ({}));

describe("getDb", () => {
  const original = process.env.DATABASE_URL;

  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as { __database?: unknown }).__database;
  });

  afterEach(() => {
    if (original === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = original;
    }
  });

  it("can be imported without DATABASE_URL", async () => {
    delete process.env.DATABASE_URL;
    await expect(import("./client")).resolves.toBeDefined();
  });

  it("throws a clear error on use when DATABASE_URL is missing", async () => {
    delete process.env.DATABASE_URL;
    const { getDb } = await import("./client");
    expect(() => getDb()).toThrow(/DATABASE_URL is not set/);
  });

  it("creates the client lazily and reuses it", async () => {
    process.env.DATABASE_URL = "postgresql://user:pw@127.0.0.1:5432/db";
    const { getDb } = await import("./client");
    const first = getDb();
    expect(first).toBeDefined();
    expect(getDb()).toBe(first);
  });

  it("verifies the certificate of a non-local database against the built-in CA", async () => {
    process.env.DATABASE_URL = "postgresql://u:pw@aws-0-eu-central-1.pooler.supabase.com:6543/db";
    const { getDb } = await import("./client");
    // The connection is lazy: nothing is opened, but the options are already fixed.
    const { SUPABASE_ROOT_CA_2021 } = await import("./supabase-ca");
    expect(getDb().$client.options.ssl).toEqual({
      ca: SUPABASE_ROOT_CA_2021,
      rejectUnauthorized: true,
    });
  });

  it("does not use TLS for a local database", async () => {
    process.env.DATABASE_URL = "postgresql://user:pw@127.0.0.1:54322/db";
    const { getDb } = await import("./client");
    expect(getDb().$client.options.ssl).toBe(false);
  });

  it("refuses a non-local database with TLS switched off", async () => {
    process.env.DATABASE_URL = "postgresql://u:pw@db.abcdefgh.supabase.co:5432/db?sslmode=disable";
    const { getDb } = await import("./client");
    expect(() => getDb()).toThrow(/without TLS/);
  });

  it("limits the pool of one server instance and closes connections that are idle", async () => {
    process.env.DATABASE_URL = "postgresql://user:pw@127.0.0.1:54322/db";
    const { getDb, DATABASE_POOL_OPTIONS } = await import("./client");
    const { options } = getDb().$client;
    // The driver's default is 10 connections that are never closed because they are idle.
    expect(options.max).toBe(5);
    expect(options.idle_timeout).toBe(20);
    expect(DATABASE_POOL_OPTIONS).toEqual({ max: 5, idle_timeout: 20 });
  });

  it("keeps the limits when the pool of a non-local database is made (TLS options on top)", async () => {
    process.env.DATABASE_URL = "postgresql://u:pw@aws-0-eu-central-1.pooler.supabase.com:6543/db";
    const { getDb } = await import("./client");
    const { options } = getDb().$client;
    expect(options.max).toBe(5);
    expect(options.idle_timeout).toBe(20);
    expect(options.prepare).toBe(false);
  });

  it("reuses the client across module reloads outside production", async () => {
    process.env.DATABASE_URL = "postgresql://user:pw@127.0.0.1:5432/db";
    const first = (await import("./client")).getDb();
    vi.resetModules();
    const second = (await import("./client")).getDb();
    expect(second).toBe(first);
  });
});
