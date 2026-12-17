import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { LOGIN_RULES, PASSWORD_RESET_RULES } from "@/lib/auth/attempt-rules";

import { resetAuditCleanup } from "./record";
import {
  blockingRuleOf,
  tryRecordLoginBlocked,
  tryRecordPasswordResetRefused,
} from "./refused-once";

const NOW = new Date("2026-12-01T10:00:00Z");
const noBlocks = { accountAndIp: null, account: null, ip: null };

/** A database that answers the lookup with `existing` and notes what is inserted. */
function fakeDb(options: { existing?: boolean; selectError?: Error; insertError?: Error } = {}) {
  const inserts: Record<string, unknown>[][] = [];
  const selects: unknown[] = [];
  const db = {
    select: () => ({
      from: () => ({
        where: (condition: unknown) => {
          selects.push(condition);
          return {
            limit: async () => {
              if (options.selectError) {
                throw options.selectError;
              }
              return options.existing ? [{ id: "e1" }] : [];
            },
          };
        },
      }),
    }),
    insert: () => ({
      values: async (rows: Record<string, unknown>[]) => {
        if (options.insertError) {
          throw options.insertError;
        }
        inserts.push(rows);
      },
    }),
    delete: () => ({ where: async () => undefined }),
    transaction: async (work: (inner: unknown) => Promise<void>) => work(db),
  };
  return { db: db as never, inserts, selects };
}

beforeEach(() => {
  resetAuditCleanup();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("blockingRuleOf", () => {
  const until = new Date(NOW.getTime() + 60_000);

  it("is null when nothing blocks", () => {
    expect(blockingRuleOf(noBlocks)).toBeNull();
  });

  it("names the rules as the ADR does, strictest combination first", () => {
    expect(blockingRuleOf({ accountAndIp: until, account: until, ip: until })?.rule).toBe(
      "account_ip",
    );
    expect(blockingRuleOf({ ...noBlocks, account: until, ip: until })?.rule).toBe("account");
    expect(blockingRuleOf({ ...noBlocks, ip: until })).toEqual({ rule: "ip", until });
  });
});

describe("tryRecordLoginBlocked", () => {
  const blocks = { ...noBlocks, ip: new Date(NOW.getTime() + 5 * 60_000) };

  it("writes the first refusal of a block, with the rule and nothing else", async () => {
    const { db, inserts } = fakeDb();
    await tryRecordLoginBlocked(db, blocks);
    expect(inserts).toHaveLength(1);
    expect(inserts[0][0]).toMatchObject({
      action: "login_blocked",
      outcome: "refused",
      details: { rule: "ip" },
    });
    expect(JSON.stringify(inserts)).not.toMatch(/@|\d+\.\d+\.\d+\.\d+/);
  });

  it("writes nothing more while the same block lasts", async () => {
    const { db, inserts } = fakeDb({ existing: true });
    await tryRecordLoginBlocked(db, blocks);
    expect(inserts).toEqual([]);
  });

  it("writes nothing when no rule blocks", async () => {
    const { db, inserts, selects } = fakeDb();
    await tryRecordLoginBlocked(db, noBlocks);
    expect(inserts).toEqual([]);
    expect(selects).toEqual([]);
  });

  it("writes nothing, and does not throw, when the lookup fails (no flood on an outage)", async () => {
    const { db, inserts } = fakeDb({ selectError: new Error("db down") });
    await expect(tryRecordLoginBlocked(db, blocks)).resolves.toBeUndefined();
    expect(inserts).toEqual([]);
  });

  it("does not throw when the write fails", async () => {
    const { db } = fakeDb({ insertError: new Error("db down") });
    await expect(tryRecordLoginBlocked(db, blocks)).resolves.toBeUndefined();
  });

  it("looks back as far as a block lasts", () => {
    expect(LOGIN_RULES.blockMs).toBe(15 * 60_000);
  });
});

describe("tryRecordPasswordResetRefused", () => {
  it.each(["account", "ip"] as const)("writes the first refusal by the %s rule", async (rule) => {
    const { db, inserts } = fakeDb();
    await tryRecordPasswordResetRefused(db, rule, NOW);
    expect(inserts[0][0]).toMatchObject({
      action: "password_reset_requested",
      outcome: "refused",
      details: { rule },
    });
  });

  it("writes a refusal without a known rule with empty details", async () => {
    const { db, inserts } = fakeDb();
    await tryRecordPasswordResetRefused(db, undefined, NOW);
    expect(inserts[0][0]).toMatchObject({ action: "password_reset_requested", outcome: "refused" });
  });

  it("writes nothing more within the hour of the limit", async () => {
    const { db, inserts } = fakeDb({ existing: true });
    await tryRecordPasswordResetRefused(db, "ip", NOW);
    expect(inserts).toEqual([]);
    expect(PASSWORD_RESET_RULES.windowMs).toBe(60 * 60_000);
  });

  it("does not throw when the lookup fails", async () => {
    const { db, inserts } = fakeDb({ selectError: new Error("db down") });
    await expect(tryRecordPasswordResetRefused(db, "ip", NOW)).resolves.toBeUndefined();
    expect(inserts).toEqual([]);
  });
});
