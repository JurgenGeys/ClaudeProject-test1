import { describe, expect, it } from "vitest";

import { assertLocalDatabase, assertLocalSupabase } from "./local-only";

const local = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
};

describe("assertLocalSupabase", () => {
  it("accepts a local Supabase (127.0.0.1 or localhost)", () => {
    expect(() => assertLocalSupabase(local)).not.toThrow();
    expect(() =>
      assertLocalSupabase({
        NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
        DATABASE_URL: "postgresql://postgres:postgres@localhost:54322/postgres",
      }),
    ).not.toThrow();
  });

  it("refuses a hosted Supabase URL", () => {
    expect(() =>
      assertLocalSupabase({ ...local, NEXT_PUBLIC_SUPABASE_URL: "https://abcdefgh.supabase.co" }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL does not point to 127\.0\.0\.1 or localhost/);
  });

  it("refuses a remote database even when the API URL is local", () => {
    expect(() =>
      assertLocalSupabase({
        ...local,
        DATABASE_URL: "postgresql://postgres:secret@db.abcdefgh.supabase.co:5432/postgres",
      }),
    ).toThrow(/DATABASE_URL does not point to/);
  });

  it("names both variables when both are remote", () => {
    expect(() =>
      assertLocalSupabase({
        NEXT_PUBLIC_SUPABASE_URL: "https://abcdefgh.supabase.co",
        DATABASE_URL: "postgresql://u:p@db.abcdefgh.supabase.co:5432/postgres",
      }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL and DATABASE_URL/);
  });

  it("does not let a look-alike host pass", () => {
    expect(() =>
      assertLocalSupabase({
        ...local,
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1.evil.example:54321",
      }),
    ).toThrow();
    expect(() =>
      assertLocalSupabase({ ...local, NEXT_PUBLIC_SUPABASE_URL: "http://localhost@evil.example/" }),
    ).toThrow();
  });

  it("refuses missing or invalid values", () => {
    expect(() => assertLocalSupabase({ DATABASE_URL: local.DATABASE_URL })).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL is not set/,
    );
    expect(() => assertLocalSupabase({ ...local, DATABASE_URL: "geen url" })).toThrow(
      /DATABASE_URL is not a valid URL/,
    );
  });
});

describe("assertLocalDatabase", () => {
  const url = (rest: string) => ({ DATABASE_URL: `postgresql://postgres:postgres@${rest}` });

  it("accepts a local database (127.0.0.1 or localhost, port 54322)", () => {
    expect(() => assertLocalDatabase(url("127.0.0.1:54322/postgres"))).not.toThrow();
    expect(() => assertLocalDatabase(url("localhost:54322/postgres"))).not.toThrow();
  });

  it("refuses a hosted database", () => {
    expect(() => assertLocalDatabase(url("db.abcdefgh.supabase.co:5432/postgres"))).toThrow(
      /Refusing to seed volume data/,
    );
  });

  it("refuses a local host on another port", () => {
    expect(() => assertLocalDatabase(url("127.0.0.1:5432/postgres"))).toThrow(/port 54322/);
    expect(() => assertLocalDatabase(url("127.0.0.1/postgres"))).toThrow(/port 54322/);
  });

  // Every URL below looks local to `new URL` (or is local in part) but sends the driver elsewhere.
  it.each([
    ["a fragment hides the real host", "localhost#@db.evil.example:5432/postgres"],
    ["a fragment with the local port", "localhost:54322#@db.evil.example:5432/postgres"],
    ["a list of hosts", "127.0.0.1,db.evil.example:54322,5432/postgres"],
    ["a second @", "localhost:54322@db.evil.example:5432/postgres"],
    ["?host= moves the host", "127.0.0.1:54322/postgres?host=db.example.com"],
    ["?hostaddr= moves the host", "127.0.0.1:54322/postgres?hostaddr=203.0.113.9"],
    ["?port= moves the port", "127.0.0.1:54322/postgres?port=5432"],
    ["a look-alike host", "127.0.0.1.evil.example:54322/postgres"],
  ])("refuses %s", (_name, rest) => {
    expect(() => assertLocalDatabase(url(rest))).toThrow(/Refusing to seed volume data/);
  });

  it("refuses a missing or invalid URL", () => {
    expect(() => assertLocalDatabase({})).toThrow(/DATABASE_URL is not set/);
    expect(() => assertLocalDatabase({ DATABASE_URL: "not a url" })).toThrow(
      /DATABASE_URL is not a valid URL/,
    );
  });
});

describe("assertLocalSupabase and the way the driver reads the database URL", () => {
  it.each([
    "postgres:postgres@localhost#@db.evil.example:5432/postgres",
    "postgres:postgres@127.0.0.1,db.evil.example:54322,5432/postgres",
    "postgres:postgres@localhost:54322@db.evil.example:5432/postgres",
    "postgres:postgres@127.0.0.1:54322/postgres?host=db.example.com",
    "postgres:postgres@127.0.0.1:54322/postgres?port=5432",
    "postgres:postgres@127.0.0.1:5432/postgres",
  ])("refuses %s", (rest) => {
    expect(() => assertLocalSupabase({ ...local, DATABASE_URL: `postgresql://${rest}` })).toThrow(
      /DATABASE_URL does not point to/,
    );
  });
});
