import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { AuthError } from "@/lib/auth/session";

import { recordAccessDenied } from "./access-denied";
import { resetAuditCleanup, type AuditDb } from "./record";

const ACTOR = "11111111-1111-4111-8111-111111111111";

function fakeDb(options: { insertError?: Error } = {}) {
  const inserts: Record<string, unknown>[][] = [];
  const db = {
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
  return { db: db as unknown as AuditDb, inserts };
}

beforeEach(() => {
  resetAuditCleanup();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("recordAccessDenied", () => {
  it("notes a signed-in user of the wrong role with the operation and the needed role", async () => {
    const { db, inserts } = fakeDb();
    await recordAccessDenied(db, new AuthError("forbidden", ACTOR), {
      operation: "tasks/createTask",
      requiredRole: "backoffice",
    });
    expect(inserts).toHaveLength(1);
    expect(inserts[0][0]).toMatchObject({
      action: "access_denied",
      outcome: "refused",
      actorId: ACTOR,
      details: { required_role: "backoffice", operation: "tasks/createTask" },
    });
  });

  it.each(["unauthenticated", "inactive", "password-pending", "unavailable"] as const)(
    "notes nothing for a %s caller: anybody on the internet can cause those",
    async (code) => {
      const { db, inserts } = fakeDb();
      await recordAccessDenied(db, new AuthError(code), {
        operation: "x",
        requiredRole: "backoffice",
      });
      expect(inserts).toEqual([]);
    },
  );

  it("notes nothing for an error that is not an AuthError", async () => {
    const { db, inserts } = fakeDb();
    await recordAccessDenied(db, new Error("boom"), { operation: "x", requiredRole: "technician" });
    expect(inserts).toEqual([]);
  });

  it("never throws when the log cannot be written: a refusal stays a refusal", async () => {
    const { db } = fakeDb({ insertError: new Error("db down") });
    await expect(
      recordAccessDenied(db, new AuthError("forbidden", ACTOR), {
        operation: "x",
        requiredRole: "technician",
      }),
    ).resolves.toBeUndefined();
  });
});
