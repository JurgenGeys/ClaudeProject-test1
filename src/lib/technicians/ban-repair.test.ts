import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { updateUserById, selectProfile, lockFor, createSupabaseAdminClient, recordAuditEvent } =
  vi.hoisted(() => ({
    updateUserById: vi.fn(),
    createSupabaseAdminClient: vi.fn(),
    selectProfile: vi.fn(),
    lockFor: vi.fn(),
    recordAuditEvent: vi.fn(),
  }));

// `changeAuthBan` (real here) makes its own admin client with a time-out; only the client is replaced.
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient }));
vi.mock("@/lib/audit", () => ({ recordAuditEvent }));

import { AUTH_BAN_DURATION } from "./auth-users";
import { AUTH_BAN_CLIENT_OPTIONS, AUTH_BAN_TIMEOUT_MS, AuthTimeoutError } from "./ban";
import { repairAuthBan } from "./ban-repair";

// A transaction whose profile query answers `selectProfile`; `lockFor` records the lock mode.
const db = {
  transaction: async (work: (tx: unknown) => Promise<unknown>) =>
    work({
      marker: "tx",
      select: () => ({
        from: () => ({
          where: () => ({
            for: (mode: string) => {
              lockFor(mode);
              return selectProfile();
            },
          }),
        }),
      }),
    }),
} as unknown as Parameters<typeof repairAuthBan>[0];
const admin = { auth: { admin: { updateUserById } } };

const technician = { role: "technician", isActive: true, invitePending: false };

beforeEach(() => {
  vi.resetAllMocks();
  createSupabaseAdminClient.mockReturnValue(admin);
  updateUserById.mockResolvedValue({ error: null });
  recordAuditEvent.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("repairAuthBan", () => {
  it("lifts a block that Auth still has on an active technician", async () => {
    selectProfile.mockResolvedValue([technician]);
    expect(await repairAuthBan(db, "u1", true)).toBe("repaired");
    expect(updateUserById).toHaveBeenCalledWith("u1", { ban_duration: "none" });
  });

  it("sets the block on a switched-off technician that Auth does not block", async () => {
    selectProfile.mockResolvedValue([{ ...technician, isActive: false }]);
    expect(await repairAuthBan(db, "u1", false)).toBe("repaired");
    expect(updateUserById).toHaveBeenCalledWith("u1", { ban_duration: AUTH_BAN_DURATION });
  });

  it("logs a corrected block with the technician id only, and logs nothing when nothing changed", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    selectProfile.mockResolvedValue([technician]);
    await repairAuthBan(db, "0b9f0a3e-6b0e-4c53-9d2b-1f0f7d9c2a11", true);
    expect(info).toHaveBeenCalledTimes(1);
    expect(info).toHaveBeenCalledWith(
      "Block of a technician corrected:",
      JSON.stringify({
        event: "auth_ban_repaired",
        profile: "0b9f0a3e-6b0e-4c53-9d2b-1f0f7d9c2a11",
        blocked: false,
      }),
    );
    info.mockClear();
    await repairAuthBan(db, "u1", false);
    expect(info).not.toHaveBeenCalled();
  });

  it("logs nothing when Auth refuses the change", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    selectProfile.mockResolvedValue([technician]);
    updateUserById.mockResolvedValue({ error: new Error("refused") });
    await expect(repairAuthBan(db, "u1", true)).rejects.toThrow();
    expect(info).not.toHaveBeenCalled();
  });

  it("writes auth_ban_repaired in the same transaction, before the Auth change: id and direction only", async () => {
    const id = "0b9f0a3e-6b0e-4c53-9d2b-1f0f7d9c2a11";
    selectProfile.mockResolvedValue([technician]);
    recordAuditEvent.mockImplementation(async () => {
      // At the moment the event is written, Auth has not been touched yet.
      expect(updateUserById).not.toHaveBeenCalled();
    });
    await repairAuthBan(db, id, true);
    expect(recordAuditEvent).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ marker: "tx" }),
      {
        action: "auth_ban_repaired",
        outcome: "success",
        objectId: id,
        details: { direction: "unblocked" },
      },
    );

    selectProfile.mockResolvedValue([{ ...technician, isActive: false }]);
    recordAuditEvent.mockClear();
    updateUserById.mockClear();
    await repairAuthBan(db, id, false);
    expect(recordAuditEvent.mock.calls[0][1]).toMatchObject({ details: { direction: "blocked" } });
    // No actor, and nothing that names a person.
    expect(recordAuditEvent.mock.calls[0][1]).not.toHaveProperty("actorId");
  });

  it("does not touch Auth when the event cannot be written", async () => {
    selectProfile.mockResolvedValue([technician]);
    recordAuditEvent.mockRejectedValue(new Error("audit insert failed"));
    await expect(repairAuthBan(db, "u1", true)).rejects.toThrow("audit insert failed");
    expect(updateUserById).not.toHaveBeenCalled();
  });

  it.each([
    ["active and not blocked", technician, false],
    ["switched off and blocked", { ...technician, isActive: false }, true],
  ])("changes nothing when profile and Auth agree (%s)", async (_name, profile, authBanned) => {
    selectProfile.mockResolvedValue([profile]);
    expect(await repairAuthBan(db, "u1", authBanned)).toBe("consistent");
    expect(updateUserById).not.toHaveBeenCalled();
    expect(recordAuditEvent).not.toHaveBeenCalled();
  });

  it("locks the profile row before it decides, like switching on and off", async () => {
    selectProfile.mockResolvedValue([technician]);
    await repairAuthBan(db, "u1", true);
    expect(lockFor).toHaveBeenCalledWith("update");
  });

  it.each([
    ["no profile", []],
    ["an office user", [{ ...technician, role: "backoffice" }]],
    ["an invited technician", [{ ...technician, invitePending: true }]],
    [
      "an invited technician who is not active",
      [{ ...technician, invitePending: true, isActive: false }],
    ],
  ])("leaves %s alone", async (_name, rows) => {
    selectProfile.mockResolvedValue(rows);
    expect(await repairAuthBan(db, "u1", true)).toBe("not-applicable");
    expect(await repairAuthBan(db, "u1", false)).toBe("not-applicable");
    expect(updateUserById).not.toHaveBeenCalled();
    expect(recordAuditEvent).not.toHaveBeenCalled();
  });

  it("throws when Auth refuses, so the transaction ends and the caller can log it", async () => {
    selectProfile.mockResolvedValue([technician]);
    updateUserById.mockResolvedValue({ error: new Error("refused") });
    await expect(repairAuthBan(db, "u1", true)).rejects.toThrow(
      "Changing the block of the Auth account failed",
    );
  });

  it("uses the admin client with a time-out that `changeAuthBan` creates itself", async () => {
    selectProfile.mockResolvedValue([technician]);
    await repairAuthBan(db, "u1", true);
    expect(createSupabaseAdminClient).toHaveBeenCalledExactlyOnceWith(AUTH_BAN_CLIENT_OPTIONS);
  });

  it("throws AuthTimeoutError and logs nothing when Auth does not answer in time", async () => {
    vi.useFakeTimers();
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    selectProfile.mockResolvedValue([technician]);
    updateUserById.mockReturnValue(new Promise(() => {}));
    const result = repairAuthBan(db, "u1", true).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(AUTH_BAN_TIMEOUT_MS);
    expect(await result).toBeInstanceOf(AuthTimeoutError);
    expect(info).not.toHaveBeenCalled();
  });
});
