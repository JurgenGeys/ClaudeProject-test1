import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireRole = vi.fn();
vi.mock("@/lib/auth/session", () => ({
  requireRole: (...args: unknown[]) => requireRole(...args),
}));
const getLoginBlocks = vi.fn();
vi.mock("@/lib/auth/attempt-limiter", () => ({
  getLoginBlocks: (...args: unknown[]) => getLoginBlocks(...args),
}));
const getDb = vi.fn();
vi.mock("@/db/client", () => ({ getDb: () => getDb() }));

import {
  accountEmails,
  listLoginBlocks,
  listOfficeUsers,
  queryLoginBlocks,
  readAuthEmails,
} from "./login-blocks";

/** A stand-in for `db.select().from().where()` that answers with these rows. */
function dbWithRows(rows: unknown[]) {
  const where = vi.fn().mockResolvedValue(rows);
  return {
    db: { select: () => ({ from: () => ({ where }) }) } as never,
    where,
  };
}

const NOW = new Date("2026-12-15T12:00:00Z");
const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

beforeEach(() => {
  vi.resetAllMocks();
  getLoginBlocks.mockResolvedValue(new Map());
});

describe("accountEmails", () => {
  it("gives the address of the profile alone when Auth has none or the same one", () => {
    expect(accountEmails("kevin@frisair.be", undefined)).toEqual(["kevin@frisair.be"]);
    expect(accountEmails("kevin@frisair.be", "kevin@frisair.be")).toEqual(["kevin@frisair.be"]);
  });

  it("counts addresses that only differ in capitals or spaces as one", () => {
    expect(accountEmails("kevin@frisair.be", " Kevin@FrisAir.be ")).toEqual(["kevin@frisair.be"]);
  });

  it("gives both addresses when they differ (issue #141), the profile first", () => {
    expect(accountEmails("kevin@frisair.be", "k.wouters@frisair.be")).toEqual([
      "kevin@frisair.be",
      "k.wouters@frisair.be",
    ]);
  });

  it("keeps an Auth address that is not a valid address out of the way of the profile address", () => {
    expect(accountEmails("kevin@frisair.be", "geen adres")).toEqual([
      "kevin@frisair.be",
      "geen adres",
    ]);
  });
});

describe("readAuthEmails", () => {
  it("does not query for no ids", async () => {
    const { db, where } = dbWithRows([]);
    expect((await readAuthEmails(db, [])).size).toBe(0);
    expect(where).not.toHaveBeenCalled();
  });

  it("maps the id to the address and skips accounts without one", async () => {
    const { db } = dbWithRows([
      { id: A, email: "a@x.be" },
      { id: B, email: null },
    ]);
    expect(await readAuthEmails(db, [A, B])).toEqual(new Map([[A, "a@x.be"]]));
  });
});

describe("queryLoginBlocks", () => {
  const accounts = [
    { id: A, email: "kevin@frisair.be" },
    { id: B, email: "marc@frisair.be" },
  ];

  it("asks the counter (the function of the sign-in) once, for the addresses of all accounts", async () => {
    const { db } = dbWithRows([{ id: A, email: "k.wouters@frisair.be" }]);
    await queryLoginBlocks(db, accounts, NOW);
    expect(getLoginBlocks).toHaveBeenCalledTimes(1);
    expect(getLoginBlocks).toHaveBeenCalledWith(
      ["kevin@frisair.be", "k.wouters@frisair.be", "marc@frisair.be"],
      NOW,
    );
  });

  it("gives only the accounts that are blocked, keyed by id, with the end the counter gave", async () => {
    const until = new Date("2026-12-15T12:20:00Z");
    getLoginBlocks.mockResolvedValue(new Map([["marc@frisair.be", until]]));
    const { db } = dbWithRows([]);
    const blocks = await queryLoginBlocks(db, accounts, NOW);
    expect([...blocks]).toEqual([[B, until]]);
  });

  it("finds a block on the address of Auth when the profile has a different one (issue #141)", async () => {
    const until = new Date("2026-12-15T12:20:00Z");
    getLoginBlocks.mockResolvedValue(new Map([["k.wouters@frisair.be", until]]));
    const { db } = dbWithRows([{ id: A, email: "k.wouters@frisair.be" }]);
    expect((await queryLoginBlocks(db, accounts, NOW)).get(A)).toEqual(until);
  });

  it("takes the later end when both addresses of an account are blocked", async () => {
    const early = new Date("2026-12-15T12:10:00Z");
    const late = new Date("2026-12-15T12:25:00Z");
    getLoginBlocks.mockResolvedValue(
      new Map([
        ["kevin@frisair.be", early],
        ["k.wouters@frisair.be", late],
      ]),
    );
    const { db } = dbWithRows([{ id: A, email: "k.wouters@frisair.be" }]);
    expect((await queryLoginBlocks(db, accounts, NOW)).get(A)).toEqual(late);
  });

  it("gives an empty map for no accounts", async () => {
    const { db } = dbWithRows([]);
    expect((await queryLoginBlocks(db, [], NOW)).size).toBe(0);
  });
});

describe("the read functions for B7 check the role first", () => {
  it.each([
    ["listLoginBlocks", () => listLoginBlocks([{ id: A, email: "a@x.be" }])],
    ["listOfficeUsers", () => listOfficeUsers()],
  ])("%s reads nothing for anyone but the backoffice", async (_name, call) => {
    requireRole.mockRejectedValue(new Error("forbidden"));
    await expect(call()).rejects.toThrow("forbidden");
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(getDb).not.toHaveBeenCalled();
    expect(getLoginBlocks).not.toHaveBeenCalled();
  });
});
