import { eq, like, sql } from "drizzle-orm";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

// `server-only` throws outside a server bundle; `next/headers` needs a request.
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

import { getDb } from "@/db/client";
import { authAttempts } from "@/db/schema";

import {
  beginLoginAttempt,
  clearFailedLoginsOfAccount,
  clearLoginAttempts,
  getLoginBlocks,
  releaseLoginAttempt,
  reservePasswordResetRequest,
} from "./attempt-limiter";

// The counter of ADR-0005 against a real PostgreSQL: windows, blocks, clean-up and the race of
// parallel requests. Every test uses addresses of its own (prefix `limiter-test-`) and the rows are
// removed afterwards; the clock is passed in, so no test waits for real.

const MINUTE = 60_000;
const PREFIX = "limiter-test-";
const T0 = new Date("2026-12-15T12:00:00.000Z");
const at = (minutes: number) => new Date(T0.getTime() + minutes * MINUTE);
// This file owns the IP range 192.0.2.0/24 (and 2001:db8:0:1::/64); `login-blocks.db.test.ts` owns
// 198.51.100.0/24. The files run in parallel on one database and the limiter counts per IP address
// over the whole table, so no IP address may be used by two files. The moment T0 is shared on
// purpose: the clean-up of 24 hours (`deleteExpiredAttempts`) is table-wide, and two files with
// moments more than a day apart would delete each other's rows.
const IP_A = "192.0.2.101";
const IP_B = "192.0.2.102";

let counter = 0;
/** A unique address for this test, so tests cannot see each other's rows. */
function address(name = "a"): string {
  counter += 1;
  return `${PREFIX}${name}-${counter}@example.com`;
}

async function rowsOf(email: string) {
  return getDb().select().from(authAttempts).where(eq(authAttempts.email, email));
}

/** `count` failed attempts of one account and IP address, one every `step` minutes. */
async function fail(email: string, ip: string, count: number, startMinute = 0, step = 0) {
  const results = [];
  for (let index = 0; index < count; index++) {
    results.push(await beginLoginAttempt(email, ip, at(startMinute + index * step)));
  }
  return results;
}

async function removeTestRows() {
  await getDb()
    .delete(authAttempts)
    .where(like(authAttempts.email, `${PREFIX}%`));
}

afterEach(async () => {
  vi.restoreAllMocks();
  await removeTestRows();
});

afterAll(async () => {
  await removeTestRows();
  await getDb().$client.end();
});

describe("signing in: per account and IP address", () => {
  it("lets 5 attempts through and blocks the 6th, which is not written down", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address();
    const results = await fail(email, IP_A, 5, 0, 1);
    expect(results.every((result) => result.allowed)).toBe(true);

    const sixth = await beginLoginAttempt(email, IP_A, at(6));
    expect(sixth.allowed).toBe(false);
    if (!sixth.allowed) {
      expect(sixth.blocks.accountAndIp).toEqual(at(4 + 15));
    }
    // Attempts during a block are not counted: the table does not grow and the block does not move.
    expect(await rowsOf(email)).toHaveLength(5);
    await beginLoginAttempt(email, IP_A, at(10));
    await beginLoginAttempt(email, IP_A, at(18));
    expect(await rowsOf(email)).toHaveLength(5);
  });

  it("blocks from the attempt that reached the threshold, for 15 minutes, then starts again", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address();
    await fail(email, IP_A, 5, 0, 2); // the 5th is at minute 8
    expect((await beginLoginAttempt(email, IP_A, at(22.9))).allowed).toBe(false);
    const after = await beginLoginAttempt(email, IP_A, at(23));
    expect(after.allowed).toBe(true);
  });

  it("does not block when the failed attempts are spread over more than 15 minutes", async () => {
    const email = address();
    const results = await fail(email, IP_A, 8, 0, 4);
    expect(results.every((result) => result.allowed)).toBe(true);
  });

  it("still lets the same account in from another IP address, and another account from the same one", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address();
    await fail(email, IP_A, 5);
    expect((await beginLoginAttempt(email, IP_A, at(1))).allowed).toBe(false);
    expect((await beginLoginAttempt(email, IP_B, at(1))).allowed).toBe(true);
    expect((await beginLoginAttempt(address("other"), IP_A, at(1))).allowed).toBe(true);
  });

  it("treats an address that does not exist like any other (it is just a key)", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const unknown = `${PREFIX}bestaat-niet-${++counter}@example.com`;
    await fail(unknown, IP_A, 5);
    expect((await beginLoginAttempt(unknown, IP_A, at(1))).allowed).toBe(false);
  });
});

describe("signing in: per account and per IP address", () => {
  it("blocks an account after 20 failed attempts from 5 IP addresses (4 each), from any address", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address();
    for (let index = 0; index < 5; index++) {
      const results = await fail(email, `192.0.2.${index + 1}`, 4, index * 0.1);
      expect(results.every((result) => result.allowed)).toBe(true);
    }
    const blocked = await beginLoginAttempt(email, "192.0.2.200", at(2));
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) {
      expect(blocked.blocks.account).not.toBeNull();
      expect(blocked.blocks.accountAndIp).toBeNull();
    }
  });

  it("blocks an IP address after 30 failed attempts over 10 accounts, also for a new account", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    for (let index = 0; index < 10; index++) {
      const results = await fail(address(`ip${index}`), IP_B, 3, index * 0.1);
      expect(results.every((result) => result.allowed)).toBe(true);
    }
    const blocked = await beginLoginAttempt(address("new"), IP_B, at(2));
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) {
      expect(blocked.blocks.ip).not.toBeNull();
    }
    // Another IP address is not affected.
    expect((await beginLoginAttempt(address("new"), IP_A, at(2))).allowed).toBe(true);
  });
});

describe("signing in: ending an attempt", () => {
  it("forgets the failed attempts of this account and IP address after a sign-in, and no others", async () => {
    const email = address();
    await fail(email, IP_A, 3);
    await fail(email, IP_B, 2);
    const begun = await beginLoginAttempt(email, IP_A, at(1));
    if (!begun.allowed) {
      throw new Error("expected the attempt to be allowed");
    }
    await clearLoginAttempts(begun.attempt);
    const left = await rowsOf(email);
    expect(left.map((row) => row.ip)).toEqual([IP_B, IP_B]);
  });

  it("does not count a released attempt (technical problem, limit of Supabase)", async () => {
    const email = address();
    for (let index = 0; index < 10; index++) {
      const begun = await beginLoginAttempt(email, IP_A, at(index * 0.1));
      if (!begun.allowed) {
        throw new Error("a released attempt must not count");
      }
      await releaseLoginAttempt(begun.attempt);
    }
    expect(await rowsOf(email)).toHaveLength(0);
  });

  it("keeps an attempt that is not ended (a wrong password) as a failed attempt", async () => {
    const email = address();
    await fail(email, IP_A, 2);
    expect(await rowsOf(email)).toHaveLength(2);
  });

  it("stores the normalised address, the IP address, the kind and the moment, and nothing else", async () => {
    const email = address();
    await beginLoginAttempt(email, "2001:db8:0:1::/64", at(0));
    const [row] = await rowsOf(email);
    // `clearedAt` is the mark of a lifted block (#144): empty until then, and no personal data.
    expect(Object.keys(row!).sort()).toEqual([
      "attemptedAt",
      "clearedAt",
      "email",
      "id",
      "ip",
      "kind",
    ]);
    expect(row).toMatchObject({
      kind: "login",
      email,
      ip: "2001:db8:0:1::/64",
      attemptedAt: at(0),
      clearedAt: null,
    });
  });
});

describe("signing in: parallel requests (the order of the ADR: write down, count, then go on)", () => {
  it("never lets more than 5 of 12 simultaneous attempts through for one account and IP address", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address();
    const results = await Promise.all(
      Array.from({ length: 12 }, () => beginLoginAttempt(email, IP_A, at(0))),
    );
    const allowed = results.filter((result) => result.allowed).length;
    expect(allowed).toBeLessThanOrEqual(5);
    // Whatever was allowed is still written down; whatever was refused is not.
    expect(await rowsOf(email)).toHaveLength(allowed);
  });
});

describe("clean-up after 24 hours", () => {
  it("removes rows older than 24 hours on the next attempt, and keeps younger ones", async () => {
    const old = address("old");
    const young = address("young");
    await getDb()
      .insert(authAttempts)
      .values([
        { kind: "login", email: old, ip: IP_A, attemptedAt: at(-24 * 60 - 1) },
        { kind: "password_reset", email: old, ip: IP_A, attemptedAt: at(-24 * 60 - 1) },
        { kind: "login", email: young, ip: IP_A, attemptedAt: at(-23 * 60) },
      ]);
    await beginLoginAttempt(address("trigger"), IP_B, at(0));
    expect(await rowsOf(old)).toHaveLength(0);
    expect(await rowsOf(young)).toHaveLength(1);
  });

  it("also cleans when a mail is requested", async () => {
    const old = address("old");
    await getDb()
      .insert(authAttempts)
      .values({ kind: "login", email: old, ip: IP_A, attemptedAt: at(-24 * 60 - 1) });
    await reservePasswordResetRequest(address("trigger"), IP_B, at(0));
    expect(await rowsOf(old)).toHaveLength(0);
  });
});

describe("getLoginBlocks (for the screen of the backoffice)", () => {
  it("gives the end of the block rounded up to the minute, only for blocked accounts", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const blocked = address("blocked");
    const free = address("free");
    // The 5th attempt at 12:04:30, so the block ends at 12:19:30: shown as 12:20.
    await fail(blocked, IP_A, 4, 0, 1);
    await beginLoginAttempt(blocked, IP_A, new Date(at(4).getTime() + 30_000));
    await fail(free, IP_A, 4, 0, 1);

    const blocks = await getLoginBlocks([blocked, free], at(5));
    expect([...blocks.keys()]).toEqual([blocked]);
    expect(blocks.get(blocked)).toEqual(at(20));
  });

  it("matches what the sign-in decides, also for an address typed differently", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address("case");
    await fail(email, IP_A, 5);
    const blocks = await getLoginBlocks([email.toUpperCase()], at(1));
    expect(blocks.get(email.toUpperCase())).toEqual(at(15));
    const sixth = await beginLoginAttempt(email, IP_A, at(1));
    expect(sixth.allowed).toBe(false);
  });

  it("is empty again after the block, and for something that is no address", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address();
    await fail(email, IP_A, 5);
    expect((await getLoginBlocks([email], at(14))).size).toBe(1);
    expect((await getLoginBlocks([email], at(15))).size).toBe(0);
    expect((await getLoginBlocks(["geen adres", ""], at(1))).size).toBe(0);
    expect((await getLoginBlocks([], at(1))).size).toBe(0);
  });

  it("does not show a block per IP address as a block of an account", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const emails = Array.from({ length: 10 }, (_, index) => address(`ip${index}`));
    for (const [index, email] of emails.entries()) {
      await fail(email, IP_B, 3, index * 0.1);
    }
    expect((await getLoginBlocks(emails, at(2))).size).toBe(0);
  });
});

describe("clearFailedLoginsOfAccount (a new password after a reset link, K12)", () => {
  it("lifts the failed sign-in attempts of the account on every IP address, and nothing else", async () => {
    const email = address();
    const other = address("other");
    await fail(email, IP_A, 3);
    await fail(email, IP_B, 2);
    await fail(other, IP_A, 2);
    await reservePasswordResetRequest(email, IP_A, at(0));

    await clearFailedLoginsOfAccount(email.toUpperCase());

    // The rows are marked, not removed (#144): they still count for the rule per IP address.
    const left = await rowsOf(email);
    expect(left).toHaveLength(6);
    expect(left.filter((row) => row.kind === "login").every((row) => row.clearedAt)).toBe(true);
    expect(left.find((row) => row.kind === "password_reset")?.clearedAt).toBeNull();
    // The rows of another account on the same IP address are not touched.
    const others = await rowsOf(other);
    expect(others).toHaveLength(2);
    expect(others.every((row) => row.clearedAt === null)).toBe(true);
  });

  it("makes a blocked account free to sign in at once", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address();
    await fail(email, IP_A, 5);
    expect((await beginLoginAttempt(email, IP_A, at(1))).allowed).toBe(false);
    await clearFailedLoginsOfAccount(email);
    expect((await beginLoginAttempt(email, IP_A, at(2))).allowed).toBe(true);
  });

  it("lifts the attempts on every address that is passed, normalised, and skips what is no address (issue #141)", async () => {
    const profileEmail = address("profile");
    const authEmail = address("auth");
    const other = address("other");
    await fail(profileEmail, IP_A, 2);
    await fail(authEmail, IP_B, 3);
    await fail(other, IP_A, 1);

    await clearFailedLoginsOfAccount([
      ` ${profileEmail.toUpperCase()} `,
      authEmail,
      "geen adres",
      undefined,
      null,
    ]);

    const lifted = (email: string) =>
      rowsOf(email).then((rows) => rows.map((row) => !!row.clearedAt));
    expect(await lifted(profileEmail)).toEqual([true, true]);
    expect(await lifted(authEmail)).toEqual([true, true, true]);
    expect(await lifted(other)).toEqual([false]);
  });

  it("does not change the moment of rows that were lifted before", async () => {
    const email = address();
    await fail(email, IP_A, 2);
    await clearFailedLoginsOfAccount(email);
    const first = (await rowsOf(email)).map((row) => row.clearedAt?.getTime());
    await clearFailedLoginsOfAccount(email);
    expect((await rowsOf(email)).map((row) => row.clearedAt?.getTime())).toEqual(first);
  });

  it("does nothing for something that is no address", async () => {
    await expect(clearFailedLoginsOfAccount("geen adres")).resolves.toBeUndefined();
    await expect(clearFailedLoginsOfAccount([])).resolves.toBeUndefined();
  });
});

describe("wachtwoord vergeten", () => {
  it("allows 3 requests per address per hour and refuses the 4th, without writing it down", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address();
    for (let index = 0; index < 3; index++) {
      expect(await reservePasswordResetRequest(email, `192.0.2.${index + 1}`, at(index))).toEqual({
        allowed: true,
      });
    }
    expect(await reservePasswordResetRequest(email, "192.0.2.50", at(10))).toEqual({
      allowed: false,
      rule: "account",
    });
    expect(await rowsOf(email)).toHaveLength(3);
    // An hour after the first request there is room again.
    expect(await reservePasswordResetRequest(email, "192.0.2.50", at(60))).toEqual({
      allowed: true,
    });
  });

  it("allows 10 requests per IP address per hour and refuses the 11th, also for unknown addresses", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    for (let index = 0; index < 10; index++) {
      expect(
        await reservePasswordResetRequest(address(`r${index}`), IP_B, at(index * 0.1)),
      ).toEqual({ allowed: true });
    }
    expect(await reservePasswordResetRequest(address("r-extra"), IP_B, at(2))).toEqual({
      allowed: false,
      rule: "ip",
    });
    expect(await reservePasswordResetRequest(address("r-extra"), IP_A, at(2))).toEqual({
      allowed: true,
    });
  });

  it("counts apart from signing in: failed passwords do not use up the mails, nor the other way round", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address();
    await fail(email, IP_A, 5);
    expect(await reservePasswordResetRequest(email, IP_A, at(1))).toEqual({ allowed: true });

    const other = address("other");
    for (let index = 0; index < 3; index++) {
      await reservePasswordResetRequest(other, IP_B, at(index));
    }
    expect((await beginLoginAttempt(other, IP_B, at(4))).allowed).toBe(true);
  });

  it("never lets more than 3 of 8 simultaneous requests for one address through", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address();
    const results = await Promise.all(
      Array.from({ length: 8 }, () => reservePasswordResetRequest(email, IP_A, at(0))),
    );
    const allowed = results.filter((result) => result.allowed).length;
    expect(allowed).toBeLessThanOrEqual(3);
    expect(await rowsOf(email)).toHaveLength(allowed);
  });
});

describe("logging", () => {
  it("logs a block with the rule, and never the address or the IP address", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address();
    await fail(email, IP_A, 5);
    await beginLoginAttempt(email, IP_A, at(1));
    expect(warn).toHaveBeenCalledWith(
      "Auth attempt limiter:",
      JSON.stringify({ event: "login_blocked", rule: "account_and_ip" }),
    );
    const logged = JSON.stringify(warn.mock.calls);
    expect(logged).not.toContain(email);
    expect(logged).not.toContain(IP_A);
  });
});

describe("the table", () => {
  it("only holds the two kinds, and rejects an address that is too long", async () => {
    await expect(
      getDb().execute(
        sql`insert into auth_attempts (kind, email, ip) values ('other', ${address()}, ${IP_A})`,
      ),
    ).rejects.toThrow();
    await expect(
      getDb()
        .insert(authAttempts)
        .values({ kind: "login", email: `${PREFIX}${"a".repeat(330)}`, ip: IP_A }),
    ).rejects.toThrow();
    await expect(
      getDb()
        .insert(authAttempts)
        .values({ kind: "login", email: address(), ip: "x".repeat(65) }),
    ).rejects.toThrow();
  });
});
