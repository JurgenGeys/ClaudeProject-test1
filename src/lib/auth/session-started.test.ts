import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { readSessionStartedAt } from "./session-started";

const SESSION_ID = "5e5510a9-0000-4000-8000-000000000001";

function dbReturning(rows: unknown[]) {
  const execute = vi.fn().mockResolvedValue(rows);
  return { db: { execute } as unknown as Parameters<typeof readSessionStartedAt>[0], execute };
}

describe("readSessionStartedAt", () => {
  it("turns the epoch seconds of the database into a date", async () => {
    const { db } = dbReturning([{ started: 1_764_576_000.123456 }]);
    expect(await readSessionStartedAt(db, SESSION_ID)).toEqual(new Date(1_764_576_000_123));
  });

  it("accepts the number as a string (a driver that does not parse float8)", async () => {
    const { db } = dbReturning([{ started: "1764576000" }]);
    expect(await readSessionStartedAt(db, SESSION_ID)).toEqual(new Date(1_764_576_000_000));
  });

  it("returns null when the session does not exist", async () => {
    const { db } = dbReturning([]);
    expect(await readSessionStartedAt(db, SESSION_ID)).toBeNull();
  });

  it("returns null for a missing or unreadable value", async () => {
    expect(await readSessionStartedAt(dbReturning([{ started: null }]).db, SESSION_ID)).toBeNull();
    expect(await readSessionStartedAt(dbReturning([{ started: "x" }]).db, SESSION_ID)).toBeNull();
  });

  it("does not ask the database about something that is no session id", async () => {
    const { db, execute } = dbReturning([{ started: 1 }]);
    expect(await readSessionStartedAt(db, "1; drop table x")).toBeNull();
    expect(execute).not.toHaveBeenCalled();
  });
});
