import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { AUDIT_CLEANUP_INTERVAL_MS } from "./retention";
import {
  recordAuditEvent,
  recordAuditEvents,
  resetAuditCleanup,
  tryRecordAuditEvent,
  type AuditDb,
} from "./record";

const actor = "11111111-1111-4111-8111-111111111111";
const object = "22222222-2222-4222-8222-222222222222";
const other = "33333333-3333-4333-8333-333333333333";

function fakeDb(options: { insertError?: Error; deleteError?: Error } = {}) {
  const inserts: Record<string, unknown>[][] = [];
  const state = { deletes: 0, transactions: 0 };
  const db = {
    insert: () => ({
      values: async (rows: Record<string, unknown>[]) => {
        if (options.insertError) {
          throw options.insertError;
        }
        inserts.push(rows);
      },
    }),
    delete: () => ({
      where: async () => {
        state.deletes += 1;
        if (options.deleteError) {
          throw options.deleteError;
        }
      },
    }),
    transaction: async (work: (inner: unknown) => Promise<void>) => {
      state.transactions += 1;
      await work(db);
    },
  };
  return { db: db as unknown as AuditDb, inserts, state };
}

const taskCancelled = {
  action: "task_cancelled",
  outcome: "success",
  actorId: actor,
  objectId: object,
  details: { from_status: "open", to_status: "cancelled" },
} as const;

beforeEach(() => {
  resetAuditCleanup();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("recordAuditEvent", () => {
  it("writes one row with the checked values and no time (the database sets it)", async () => {
    const { db, inserts } = fakeDb();
    await recordAuditEvent(db, taskCancelled);
    expect(inserts).toEqual([
      [
        {
          actorId: actor,
          action: "task_cancelled",
          outcome: "success",
          objectType: "task",
          objectId: object,
          details: { from_status: "open", to_status: "cancelled" },
        },
      ],
    ]);
    expect(Object.keys(inserts[0]![0]!)).not.toContain("occurredAt");
    expect(Object.keys(inserts[0]![0]!)).not.toContain("ip");
  });

  it("writes nothing for an event that does not follow the list, and throws", async () => {
    const { db, inserts } = fakeDb();
    const wrong = {
      ...taskCancelled,
      details: { from_status: "open", to_status: "cancelled", email: "a@b.be" },
    };
    await expect(recordAuditEvent(db, wrong as never)).rejects.toThrow(/unrecognized_keys/);
    expect(inserts).toEqual([]);
  });

  it("passes on a failure of the database, so a transaction rolls back", async () => {
    const { db } = fakeDb({ insertError: new Error("insert failed") });
    await expect(recordAuditEvent(db, taskCancelled)).rejects.toThrow("insert failed");
  });
});

describe("recordAuditEvents", () => {
  it("writes several events in one insert", async () => {
    const { db, inserts } = fakeDb();
    await recordAuditEvents(db, [
      { action: "task_invoiced", outcome: "success", actorId: actor, objectId: object },
      { action: "task_invoiced", outcome: "success", actorId: actor, objectId: other },
    ]);
    expect(inserts).toHaveLength(1);
    expect(inserts[0]).toHaveLength(2);
  });

  it("checks every event before it writes the first, so one wrong event writes nothing", async () => {
    const { db, inserts } = fakeDb();
    await expect(
      recordAuditEvents(db, [
        { action: "task_invoiced", outcome: "success", actorId: actor, objectId: object },
        { action: "task_invoiced", outcome: "success", actorId: "not-a-uuid" },
      ]),
    ).rejects.toThrow(/actor/);
    expect(inserts).toEqual([]);
  });

  it("writes nothing for an empty list", async () => {
    const { db, inserts, state } = fakeDb();
    await recordAuditEvents(db, []);
    expect(inserts).toEqual([]);
    expect(state.transactions).toBe(0);
  });
});

describe("the clean-up after the retention period", () => {
  const start = new Date("2026-12-17T10:00:00Z");

  it("runs on the first write of a process, in a transaction of its own (a savepoint inside the caller's)", async () => {
    const { db, state } = fakeDb();
    await recordAuditEvent(db, taskCancelled, start);
    expect(state).toEqual({ deletes: 1, transactions: 1 });
  });

  it("runs at most once per hour", async () => {
    const { db, state } = fakeDb();
    await recordAuditEvent(db, taskCancelled, start);
    await recordAuditEvent(db, taskCancelled, new Date(start.getTime() + 60_000));
    await recordAuditEvent(
      db,
      taskCancelled,
      new Date(start.getTime() + AUDIT_CLEANUP_INTERVAL_MS - 1),
    );
    expect(state.deletes).toBe(1);
    await recordAuditEvent(
      db,
      taskCancelled,
      new Date(start.getTime() + AUDIT_CLEANUP_INTERVAL_MS),
    );
    expect(state.deletes).toBe(2);
  });

  it("does not fail the write when the delete fails, and logs only the kind of error", async () => {
    const { db, inserts } = fakeDb({ deleteError: new Error("secret@example.com") });
    await expect(recordAuditEvent(db, taskCancelled, start)).resolves.toBeUndefined();
    expect(inserts).toHaveLength(1);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("secret@example.com");
    expect(console.error).toHaveBeenCalled();
  });

  it("does not run when the write itself failed", async () => {
    const { db, state } = fakeDb({ insertError: new Error("no") });
    await expect(recordAuditEvent(db, taskCancelled, start)).rejects.toThrow("no");
    expect(state.deletes).toBe(0);
  });
});

describe("tryRecordAuditEvent", () => {
  it("writes like recordAuditEvent", async () => {
    const { db, inserts } = fakeDb();
    await tryRecordAuditEvent(db, taskCancelled);
    expect(inserts).toHaveLength(1);
  });

  it("never throws: a failure goes to the server log with the event name and the ids, and no value", async () => {
    const { db } = fakeDb({ insertError: new Error("jan@voorbeeld.be wachtwoord") });
    await expect(tryRecordAuditEvent(db, taskCancelled)).resolves.toBeUndefined();
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).toContain("task_cancelled");
    expect(logged).toContain(actor);
    expect(logged).toContain(object);
    expect(logged).not.toContain("jan@voorbeeld.be");
    expect(logged).not.toContain("wachtwoord");
  });

  it("also does not throw for an event that does not follow the list", async () => {
    const { db, inserts } = fakeDb();
    await expect(
      tryRecordAuditEvent(db, { action: "nope", outcome: "success" } as never),
    ).resolves.toBeUndefined();
    expect(inserts).toEqual([]);
  });
});
