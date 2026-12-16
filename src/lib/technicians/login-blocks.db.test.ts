import { like, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

// `server-only` throws outside a server bundle; `next/headers` needs a request.
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/auth/session", () => ({ requireRole: vi.fn() }));

import type { Database } from "@/db/client";
import { getDb } from "@/db/client";
import * as schema from "@/db/schema";
import { authAttempts } from "@/db/schema";
import {
  beginLoginAttempt,
  clearFailedLoginsOfAccount,
  getLoginBlocks,
} from "@/lib/auth/attempt-limiter";

import { queryActiveProfileName } from "./queries";
import { accountEmails, queryLoginBlocks, queryOfficeUsers, readAuthEmails } from "./login-blocks";

// The block labels and the lifting of B7 (BT-22) against a real PostgreSQL. The profiles and
// `auth.users` rows live in a transaction that is rolled back; the counter (`auth_attempts`) is
// written by the limiter on its own connection, so those rows are committed and removed again
// afterwards (prefix `blocks-test-`). The clock is passed in, so nothing waits for real.

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Start the local Supabase (`supabase start`) and set DATABASE_URL.",
  );
}

const MINUTE = 60_000;
const PREFIX = "blocks-test-";
const T0 = new Date("2026-12-15T12:00:00.000Z");
const at = (minutes: number) => new Date(T0.getTime() + minutes * MINUTE);
// This file owns the IP range 198.51.100.0/24; `attempt-limiter.db.test.ts` owns 192.0.2.0/24. The
// files run in parallel on one database and the limiter counts per IP address over the whole table,
// so no IP address may be used by two files. T0 is shared on purpose (see the other file): the
// clean-up of 24 hours is table-wide.
const IP_A = "198.51.100.101";
const IP_B = "198.51.100.102";
const IP_C = "198.51.100.103";

class Rollback extends Error {}

let client: postgres.Sql;
let db: ReturnType<typeof drizzle<typeof schema>>;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

beforeAll(() => {
  client = postgres(url!, { max: 1, prepare: false });
  db = drizzle(client, { schema });
});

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
  await client.end();
  await getDb().$client.end();
});

async function inRolledBackTransaction(work: (tx: Tx) => Promise<void>): Promise<void> {
  await expect(
    db.transaction(async (tx) => {
      await work(tx);
      throw new Rollback();
    }),
  ).rejects.toBeInstanceOf(Rollback);
}

let counter = 0;
/** A unique address for this test, so tests cannot see each other's rows. */
function address(name = "a"): string {
  counter += 1;
  return `${PREFIX}${name}-${counter}@example.com`;
}

/**
 * An account: an `auth.users` row (with `authEmail`, which may differ from the profile) and a
 * profile. Returns the id.
 */
async function createAccount(
  tx: Tx,
  fields: {
    name: string;
    email: string;
    authEmail?: string;
    role?: "backoffice" | "technician";
    isActive?: boolean;
    invitePending?: boolean;
  },
): Promise<string> {
  const [user] = await tx.execute<{ id: string }>(
    sql`insert into auth.users (id, email) values (gen_random_uuid(), ${fields.authEmail ?? fields.email}) returning id`,
  );
  const isActive = fields.isActive ?? true;
  await tx.execute(sql`
    insert into public.profiles (id, full_name, email, role, is_active, deactivated_at, invite_pending)
    values (${user.id}, ${fields.name}, ${fields.email}, ${fields.role ?? "technician"}, ${isActive},
            ${isActive ? null : new Date().toISOString()}, ${fields.invitePending ?? false})
  `);
  return user.id;
}

/** `count` failed attempts of one account and IP address, all at the same minute. */
async function fail(email: string, ip: string, count: number, minute = 0) {
  for (let index = 0; index < count; index++) {
    await beginLoginAttempt(email, ip, at(minute));
  }
}

describe("queryOfficeUsers", () => {
  it("lists the active backoffice users with a password, by name, and nobody else", async () => {
    await inRolledBackTransaction(async (tx) => {
      const suffix = "@office-test.example";
      await createAccount(tx, { name: "Zoë Kantoor", email: `zoe${suffix}`, role: "backoffice" });
      await createAccount(tx, { name: "Anna Kantoor", email: `anna${suffix}`, role: "backoffice" });
      await createAccount(tx, {
        name: "Uit Kantoor",
        email: `uit${suffix}`,
        role: "backoffice",
        isActive: false,
      });
      await createAccount(tx, {
        name: "Nieuw Kantoor",
        email: `nieuw${suffix}`,
        role: "backoffice",
        invitePending: true,
      });
      await createAccount(tx, { name: "Kevin Technieker", email: `kevin${suffix}` });

      const rows = await queryOfficeUsers(tx as unknown as Database);
      const mine = rows.filter((row) => row.email.endsWith(suffix));
      expect(mine.map((row) => row.fullName)).toEqual(["Anna Kantoor", "Zoë Kantoor"]);
      expect(Object.keys(mine[0]!).sort()).toEqual(["email", "fullName", "id"]);
    });
  });
});

describe("readAuthEmails", () => {
  it("gives the address in Auth, which can differ from the one in the profile", async () => {
    await inRolledBackTransaction(async (tx) => {
      const same = await createAccount(tx, { name: "Een", email: "een@blocks-auth.example" });
      const differs = await createAccount(tx, {
        name: "Twee",
        email: "twee@blocks-auth.example",
        authEmail: "t.wee@blocks-auth.example",
      });
      const emails = await readAuthEmails(tx as unknown as Database, [same, differs]);
      expect(emails.get(same)).toBe("een@blocks-auth.example");
      expect(emails.get(differs)).toBe("t.wee@blocks-auth.example");
    });
  });
});

describe("queryLoginBlocks (what B7 shows)", () => {
  it("shows the end of a block per account and nothing for an account that is not blocked", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const blockedEmail = address("blocked");
    const freeEmail = address("free");
    await fail(blockedEmail, IP_A, 5);
    await fail(freeEmail, IP_A, 2);

    await inRolledBackTransaction(async (tx) => {
      const blocked = await createAccount(tx, { name: "Kevin", email: blockedEmail });
      const free = await createAccount(tx, { name: "Jens", email: freeEmail });
      const result = await queryLoginBlocks(
        tx as unknown as Database,
        [
          { id: blocked, email: blockedEmail },
          { id: free, email: freeEmail },
        ],
        at(3),
      );
      // The 5th attempt at minute 0 starts a block of 15 minutes.
      expect([...result]).toEqual([[blocked, at(15)]]);
    });
  });

  it("shows a block that sits on the address of Auth when the profile has another one (issue #141)", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const profileEmail = address("profile");
    const authEmail = address("auth");
    // Somebody signed in with the address of Auth, which is the one Supabase knows.
    await fail(authEmail, IP_A, 5);

    await inRolledBackTransaction(async (tx) => {
      const id = await createAccount(tx, { name: "Kevin", email: profileEmail, authEmail });
      const result = await queryLoginBlocks(
        tx as unknown as Database,
        [{ id, email: profileEmail }],
        at(1),
      );
      expect(result.get(id)).toEqual(at(15));
    });
  });

  it("takes the later end when both addresses are blocked", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const profileEmail = address("profile");
    const authEmail = address("auth");
    await fail(profileEmail, IP_A, 5, 0);
    await fail(authEmail, IP_A, 5, 4);

    await inRolledBackTransaction(async (tx) => {
      const id = await createAccount(tx, { name: "Kevin", email: profileEmail, authEmail });
      const result = await queryLoginBlocks(
        tx as unknown as Database,
        [{ id, email: profileEmail }],
        at(5),
      );
      expect(result.get(id)).toEqual(at(19));
    });
  });

  it("shows a block of the account from any IP address, but not the block of an IP address alone (K11)", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const onOtherIp = address("other-ip");
    const bystander = address("bystander");
    await fail(onOtherIp, IP_B, 5);
    // 30 failed attempts of 30 other addresses from one IP address block that address (K11) ...
    for (let index = 0; index < 30; index++) {
      await beginLoginAttempt(address("crowd"), IP_A, at(0));
    }
    // ... and that blocks a sign-in of this account from there, without being about the account.
    expect((await beginLoginAttempt(bystander, IP_A, at(1))).allowed).toBe(false);

    await inRolledBackTransaction(async (tx) => {
      const first = await createAccount(tx, { name: "Kevin", email: onOtherIp });
      const second = await createAccount(tx, { name: "Jens", email: bystander });
      const result = await queryLoginBlocks(
        tx as unknown as Database,
        [
          { id: first, email: onOtherIp },
          { id: second, email: bystander },
        ],
        at(2),
      );
      expect([...result.keys()]).toEqual([first]);
    });
  });

  it("gives nothing once the block is over", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = address();
    await fail(email, IP_A, 5);
    await inRolledBackTransaction(async (tx) => {
      const id = await createAccount(tx, { name: "Kevin", email });
      const result = await queryLoginBlocks(tx as unknown as Database, [{ id, email }], at(16));
      expect(result.size).toBe(0);
    });
  });
});

describe("lifting a block (what unblockLogin does)", () => {
  it("frees the account on both addresses and every IP address, and leaves the rest alone", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const profileEmail = address("profile");
    const authEmail = address("auth");
    const crowd = Array.from({ length: 30 }, () => address("crowd"));
    // 30 failed attempts of 30 other addresses block IP_A; the account fails from two other ones.
    for (const email of crowd) {
      await beginLoginAttempt(email, IP_A, at(0));
    }
    await fail(profileEmail, IP_B, 5);
    await fail(authEmail, IP_C, 5);

    await inRolledBackTransaction(async (tx) => {
      const id = await createAccount(tx, { name: "Kevin", email: profileEmail, authEmail });
      const accounts = [{ id, email: profileEmail }];
      expect((await queryLoginBlocks(tx as unknown as Database, accounts, at(1))).has(id)).toBe(
        true,
      );

      const authEmails = await readAuthEmails(tx as unknown as Database, [id]);
      await clearFailedLoginsOfAccount(accountEmails(profileEmail, authEmails.get(id)));

      expect((await queryLoginBlocks(tx as unknown as Database, accounts, at(2))).size).toBe(0);
    });

    // The account can sign in again from both IP addresses that had a block on it.
    expect((await beginLoginAttempt(profileEmail, IP_B, at(2))).allowed).toBe(true);
    expect((await beginLoginAttempt(authEmail, IP_C, at(2))).allowed).toBe(true);
    // The block per IP address (30 attempts of other accounts) is still there (K11).
    const stillBlocked = await beginLoginAttempt(address("late"), IP_A, at(2));
    expect(stillBlocked.allowed).toBe(false);
  });

  it("is harmless when there is nothing to lift (the block ended by itself)", async () => {
    const email = address();
    await expect(clearFailedLoginsOfAccount([email])).resolves.toBeUndefined();
  });
});

describe("queryActiveProfileName (the confirmation after lifting)", () => {
  it("gives the name of an active profile only: not a switched-off one, an invited one or an unknown id", async () => {
    await inRolledBackTransaction(async (tx) => {
      const database = tx as unknown as Database;
      const active = await createAccount(tx, { name: "Kevin Actief", email: address("act") });
      const off = await createAccount(tx, {
        name: "Tom Uit",
        email: address("off"),
        isActive: false,
      });
      const invited = await createAccount(tx, {
        name: "Yana Nieuw",
        email: address("inv"),
        invitePending: true,
      });
      expect(await queryActiveProfileName(database, active)).toBe("Kevin Actief");
      expect(await queryActiveProfileName(database, off)).toBeNull();
      expect(await queryActiveProfileName(database, invited)).toBeNull();
      expect(
        await queryActiveProfileName(database, "22222222-2222-4222-8222-222222222222"),
      ).toBeNull();
      expect(await queryActiveProfileName(database, "geen-id")).toBeNull();
    });
  });
});

describe("lifting a block when the account also counts towards a block per IP address (#144, K11)", () => {
  async function mixedCase() {
    const email = address("mixed");
    for (let index = 0; index < 25; index++) {
      await beginLoginAttempt(address("crowd"), IP_A, at(0));
    }
    await fail(email, IP_A, 5);
    return email;
  }

  it("keeps the block of the IP address when the account's own rows made up the 30", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = await mixedCase();
    // 25 + 5 = 30 failed attempts from IP_A: the address is blocked for everybody.
    expect((await beginLoginAttempt(address("before"), IP_A, at(1))).allowed).toBe(false);

    await clearFailedLoginsOfAccount([email]);

    // The 5 rows of the account are lifted, not removed: the 30 still count for the IP address.
    expect((await beginLoginAttempt(address("after"), IP_A, at(2))).allowed).toBe(false);
    expect(await getLoginBlocks([email], at(2))).toEqual(new Map());
  });

  it("frees the account itself on that IP address, and counts new attempts from zero", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const email = await mixedCase();
    await clearFailedLoginsOfAccount([email]);

    // The account is no longer blocked per account and IP ... but its IP address still is (K11),
    // so the sign-in stays refused there until the 15 minutes of that block are over.
    expect((await beginLoginAttempt(email, IP_A, at(2))).allowed).toBe(false);
    // From another IP address the account signs in again, and counts from zero.
    expect((await beginLoginAttempt(email, IP_B, at(2))).allowed).toBe(true);
    // After the block of the IP address (15 minutes from the 30th attempt) it works there too.
    expect((await beginLoginAttempt(email, IP_A, at(16))).allowed).toBe(true);
  });
});
