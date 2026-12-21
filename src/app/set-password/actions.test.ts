import { AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// The audit log has its own tests (`src/lib/audit`, `src/db/audit-events.db.test.ts`); here the
// writer only records what the action asks of it.
const audit = vi.hoisted(() => ({
  record: vi.fn(),
  records: vi.fn(),
  tryRecord: vi.fn(),
  denied: vi.fn(),
  blocked: vi.fn(),
  resetRefused: vi.fn(),
}));
vi.mock("@/lib/audit", () => ({
  recordAuditEvent: (...args: unknown[]) => audit.record(...args),
  recordAuditEvents: (...args: unknown[]) => audit.records(...args),
  tryRecordAuditEvent: (...args: unknown[]) => audit.tryRecord(...args),
  recordAccessDenied: (...args: unknown[]) => audit.denied(...args),
  tryRecordLoginBlocked: (...args: unknown[]) => audit.blocked(...args),
  tryRecordPasswordResetRefused: (...args: unknown[]) => audit.resetRefused(...args),
}));

const { getAuthState, updateUser, signOut, returning, findProfile, cookieStore } = vi.hoisted(
  () => ({
    getAuthState: vi.fn(),
    updateUser: vi.fn(),
    signOut: vi.fn(),
    returning: vi.fn(),
    findProfile: vi.fn(),
    cookieStore: { getAll: vi.fn(), delete: vi.fn() },
  }),
);
vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("@/lib/auth/session", () => ({ getAuthState }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { updateUser, signOut } }),
}));
const set = vi.fn();
const deleteRows = vi.fn();
const execute = vi.fn();
const fakeDb = vi.hoisted(() => ({ current: undefined as unknown }));
vi.mock("@/db/client", () => ({ getDb: () => fakeDb.current }));
fakeDb.current = (() => {
  const db: Record<string, unknown> = {
    transaction: async (callback: (tx: unknown) => Promise<unknown>) => callback(db),
    execute,
    delete: () => ({ where: (condition: unknown) => deleteRows(condition) }),
    update: () => ({
      set: (...args: unknown[]) => {
        set(...args);
        return { where: () => ({ returning }) };
      },
    }),
    query: { profiles: { findFirst: findProfile } },
  };
  return db;
})();
// The rows of the counter (ADR-0005) are tested in `attempt-limiter.db.test.ts`; here only that the
// action asks for them to be cleared, for the right account, in the right situation.
const clearFailedLoginsOfAccount = vi.fn();
vi.mock("@/lib/auth/attempt-limiter", () => ({
  clearFailedLoginsOfAccount: (...args: unknown[]) => clearFailedLoginsOfAccount(...args),
}));
// The real functions, wrapped so the test can see the arguments of the delete (issue #40): the
// database mock above cannot show what the condition of the delete means.
const deleteEndedRecoveryRowsSpy = vi.fn();
vi.mock("@/lib/auth/recovery-rows", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/auth/recovery-rows")>();
  return {
    ...original,
    deleteEndedRecoveryRows: (...args: Parameters<typeof original.deleteEndedRecoveryRows>) => {
      deleteEndedRecoveryRowsSpy(...args);
      return original.deleteEndedRecoveryRows(...args);
    },
  };
});
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
}));

import { cancelPasswordReset, setPassword } from "./actions";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  return data;
}

const pending = {
  status: "password-pending" as const,
  user: { id: "u1", email: "kevin@frisair.be", fullName: "Kevin Wouters" },
};
const good = { password: "een-goed-wachtwoord", confirmPassword: "een-goed-wachtwoord" };
const technical = "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.";
const linkInvalid = "Deze link is niet meer geldig. Vraag kantoor om een nieuwe uitnodiging.";

let consoleError: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  getAuthState.mockResolvedValue(pending);
  signOut.mockResolvedValue({ error: null });
  cookieStore.getAll.mockReturnValue([{ name: "sb-local-auth-token", value: "a" }]);
  updateUser.mockResolvedValue({ data: { user: {} }, error: null });
  returning.mockResolvedValue([{ role: "technician" }]);
  deleteRows.mockResolvedValue(undefined);
  // The database clock, read before the other sessions are ended (issue #40).
  execute.mockResolvedValue([{ ms: 1_700_000_000_000 }]);
  clearFailedLoginsOfAccount.mockResolvedValue(undefined);
});

describe("setPassword: who may do it", () => {
  it.each([
    ["without a session", { status: "unauthenticated" }],
    [
      "for a user who already has a password",
      {
        status: "authenticated",
        user: { id: "u1", email: "x@y.be", fullName: "X", role: "technician" },
      },
    ],
    ["for a deactivated user", { status: "inactive" }],
  ])("refuses %s, and does not change a password", async (_name, state) => {
    getAuthState.mockResolvedValue(state);
    expect(await setPassword(null, form(good))).toEqual({
      fieldErrors: {},
      formError: linkInvalid,
    });
    expect(updateUser).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
  });

  it("refuses an expired temporary session (more than 24 hours) with the expiry message", async () => {
    getAuthState.mockResolvedValue({ status: "invite-expired" });
    expect(await setPassword(null, form(good))).toEqual({
      fieldErrors: {},
      formError: "De link is verlopen. Vraag kantoor om een nieuwe uitnodiging.",
    });
    expect(updateUser).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
  });

  it("shows the technical message when Auth cannot be reached", async () => {
    getAuthState.mockResolvedValue({ status: "unavailable" });
    expect(await setPassword(null, form(good))).toEqual({ fieldErrors: {}, formError: technical });
    expect(updateUser).not.toHaveBeenCalled();
  });
});

describe("setPassword: validation", () => {
  it("refuses a short password without calling Auth", async () => {
    const state = await setPassword(null, form({ password: "kort", confirmPassword: "kort" }));
    expect(state).toEqual({
      fieldErrors: { password: "Je wachtwoord moet minstens 12 tekens hebben." },
    });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("refuses 11 characters on the server and accepts exactly 12 (ASVS 2.1.1)", async () => {
    const eleven = "n".repeat(11);
    const state = await setPassword(null, form({ password: eleven, confirmPassword: eleven }));
    expect(state).toEqual({
      fieldErrors: { password: "Je wachtwoord moet minstens 12 tekens hebben." },
    });
    expect(updateUser).not.toHaveBeenCalled();

    const twelve = "n".repeat(12);
    await expect(
      setPassword(null, form({ password: twelve, confirmPassword: twelve })),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(updateUser).toHaveBeenCalledWith({ password: twelve });
  });

  it("refuses two passwords that differ", async () => {
    const state = await setPassword(
      null,
      form({ password: "een-goed-wachtwoord", confirmPassword: "een-ander-wachtwoord" }),
    );
    expect(state).toEqual({
      fieldErrors: { confirmPassword: "De twee wachtwoorden zijn niet gelijk." },
    });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("treats missing form fields like empty ones", async () => {
    const state = await setPassword(null, new FormData());
    expect(state?.fieldErrors.password).toBe("Je wachtwoord moet minstens 12 tekens hebben.");
  });
});

describe("setPassword: success", () => {
  it("sets the password, clears the pending flag and sends a technician to Mijn taken", async () => {
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/my-tasks");
    expect(updateUser).toHaveBeenCalledWith({ password: "een-goed-wachtwoord" });
    expect(set).toHaveBeenCalledWith({ invitePending: false, inviteVerifiedAt: null });
    // Password first, flag second: a failure in between never gives access without a password.
    expect(updateUser.mock.invocationCallOrder[0]).toBeLessThan(set.mock.invocationCallOrder[0]);
  });

  it("sends a backoffice user to the task overview", async () => {
    returning.mockResolvedValue([{ role: "backoffice" }]);
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/tasks");
  });

  it("still succeeds when a second submit already cleared the flag", async () => {
    returning.mockResolvedValue([]);
    findProfile.mockResolvedValue({ role: "technician" });
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/my-tasks");
  });

  it("accepts `same_password` so a retry after a failed second step works", async () => {
    updateUser.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("same password", 422, "same_password"),
    });
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/my-tasks");
    expect(set).toHaveBeenCalledWith({ invitePending: false, inviteVerifiedAt: null });
  });
});

describe("setPassword: when something fails", () => {
  it("puts a weak password under the field", async () => {
    updateUser.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("weak", 422, "weak_password"),
    });
    expect(await setPassword(null, form(good))).toEqual({
      fieldErrors: { password: "Dit wachtwoord is te zwak. Kies een ander wachtwoord." },
    });
    expect(set).not.toHaveBeenCalled();
  });

  it("explains that the link is no longer valid when the session has ended", async () => {
    updateUser.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("session missing", 401, "session_not_found"),
    });
    expect(await setPassword(null, form(good))).toEqual({
      fieldErrors: {},
      formError: linkInvalid,
    });
  });

  it("treats `reauthentication_needed` (a session older than 24 hours) as an ended link", async () => {
    updateUser.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError(
        "Password update requires reauthentication",
        400,
        "reauthentication_needed",
      ),
    });
    expect(await setPassword(null, form(good))).toEqual({
      fieldErrors: {},
      formError: linkInvalid,
    });
    expect(set).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });

  it("says so when there were too many attempts", async () => {
    updateUser.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("slow down", 429, "over_request_rate_limit"),
    });
    expect(await setPassword(null, form(good))).toEqual({
      fieldErrors: {},
      formError: "Te veel pogingen. Probeer het over enkele minuten opnieuw.",
    });
  });

  it.each([
    ["a network failure", new AuthRetryableFetchError("fetch failed", 0)],
    ["a server error", new AuthApiError("Internal error", 500, "unexpected_failure")],
    ["an unknown error", new AuthApiError("odd", 400, "something_else")],
  ])("gives the technical message after %s and leaves the flag alone", async (_name, error) => {
    updateUser.mockResolvedValue({ data: { user: null }, error });
    expect(await setPassword(null, form(good))).toEqual({ fieldErrors: {}, formError: technical });
    expect(set).not.toHaveBeenCalled();
  });

  it("gives the technical message when the flag cannot be cleared, and logs no password", async () => {
    returning.mockRejectedValue(new Error("db down for een-goed-wachtwoord"));
    expect(await setPassword(null, form(good))).toEqual({ fieldErrors: {}, formError: technical });
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("een-goed-wachtwoord");
  });
});

describe("setPassword: after a 'wachtwoord vergeten' link (reset-pending)", () => {
  const resetting = (role: "backoffice" | "technician") => ({
    status: "reset-pending" as const,
    sessionId: "s1",
    user: { id: "u1", email: "sofie@frisair.be", fullName: "Sofie Peeters", role },
  });
  const resetLinkExpired = "De link is verlopen. Vraag een nieuwe link aan.";
  const resetLinkInvalid = "Deze link is niet meer geldig. Vraag een nieuwe link aan.";
  const sameAsOld = "Kies een ander wachtwoord dan je vorige.";
  const sameResponse = {
    data: { user: null },
    error: new AuthApiError("same password", 422, "same_password"),
  };

  it.each([
    ["backoffice", "/tasks"],
    ["technician", "/my-tasks"],
  ] as const)(
    "sets the password for %s, ends the other sessions, deletes the recovery rows and goes home",
    async (role, path) => {
      getAuthState.mockResolvedValue(resetting(role));
      await expect(setPassword(null, form(good))).rejects.toThrow(`NEXT_REDIRECT:${path}`);
      expect(updateUser).toHaveBeenCalledWith({ password: "een-goed-wachtwoord" });
      expect(signOut).toHaveBeenCalledWith({ scope: "others" });
      expect(deleteRows).toHaveBeenCalledTimes(1);
      // The profile (and its invitation fields) is not touched by a reset of somebody who has a password.
      expect(set).not.toHaveBeenCalled();
      // Password first, the other sessions second, the rows last: a failure in between
      // leaves the user restricted, so a retry does everything again.
      const [update, others, rows] = [
        updateUser.mock.invocationCallOrder[0],
        signOut.mock.invocationCallOrder[0],
        deleteRows.mock.invocationCallOrder[0],
      ];
      expect(update).toBeLessThan(others);
      expect(others).toBeLessThan(rows);
    },
  );

  it("reads the database time before it changes anything, so a link confirmed later keeps its row (issue #40)", async () => {
    getAuthState.mockResolvedValue(resetting("backoffice"));
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/tasks");
    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute.mock.invocationCallOrder[0]).toBeLessThan(
      updateUser.mock.invocationCallOrder[0],
    );
    expect(execute.mock.invocationCallOrder[0]).toBeLessThan(signOut.mock.invocationCallOrder[0]);
  });

  it("deletes only the own row and the rows from before the sign-out: the own session id and the database time (issue #40)", async () => {
    getAuthState.mockResolvedValue(resetting("backoffice"));
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/tasks");
    expect(deleteEndedRecoveryRowsSpy).toHaveBeenCalledTimes(1);
    const [, options] = deleteEndedRecoveryRowsSpy.mock.calls[0];
    // `ownSessionId` is the session that chose the password; `signedOutAfter` is the database
    // time that was read (the mocked clock: 1_700_000_000_000 ms), not the clock of the server.
    expect(options).toEqual({
      userId: "u1",
      ownSessionId: "s1",
      signedOutAfter: new Date(1_700_000_000_000),
    });
  });

  it("changes nothing when the database time cannot be read", async () => {
    getAuthState.mockResolvedValue(resetting("backoffice"));
    execute.mockRejectedValue(new Error("db down"));
    expect(await setPassword(null, form(good))).toEqual({ fieldErrors: {}, formError: technical });
    expect(updateUser).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
    expect(deleteRows).not.toHaveBeenCalled();
  });

  it("does not read the database time for an invitation", async () => {
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/my-tasks");
    expect(execute).not.toHaveBeenCalled();
  });

  it("refuses the old password in a reset, under the field, and ends nothing", async () => {
    getAuthState.mockResolvedValue(resetting("backoffice"));
    updateUser.mockResolvedValue(sameResponse);
    expect(await setPassword(null, form(good))).toEqual({ fieldErrors: { password: sameAsOld } });
    expect(signOut).not.toHaveBeenCalled();
    expect(deleteRows).not.toHaveBeenCalled();
  });

  it("keeps the user restricted when the other sessions cannot be ended", async () => {
    getAuthState.mockResolvedValue(resetting("backoffice"));
    signOut.mockResolvedValue({ error: new AuthRetryableFetchError("fetch failed", 0) });
    expect(await setPassword(null, form(good))).toEqual({ fieldErrors: {}, formError: technical });
    expect(deleteRows).not.toHaveBeenCalled();
  });

  it("keeps the user restricted when the rows cannot be deleted, and logs no password", async () => {
    getAuthState.mockResolvedValue(resetting("backoffice"));
    deleteRows.mockRejectedValue(new Error("db down for een-goed-wachtwoord"));
    expect(await setPassword(null, form(good))).toEqual({ fieldErrors: {}, formError: technical });
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("een-goed-wachtwoord");
  });

  it("does not end any session when the password is refused", async () => {
    getAuthState.mockResolvedValue(resetting("backoffice"));
    expect(await setPassword(null, form({ password: "kort", confirmPassword: "kort" }))).toEqual({
      fieldErrors: { password: "Je wachtwoord moet minstens 12 tekens hebben." },
    });
    updateUser.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("weak", 422, "weak_password"),
    });
    await setPassword(null, form(good));
    expect(signOut).not.toHaveBeenCalled();
    expect(deleteRows).not.toHaveBeenCalled();
  });

  it("refuses an expired recovery session with the reset expiry message", async () => {
    getAuthState.mockResolvedValue({ status: "reset-expired", sessionId: "s1" });
    expect(await setPassword(null, form(good))).toEqual({
      fieldErrors: {},
      formError: resetLinkExpired,
    });
    expect(updateUser).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
    expect(deleteRows).not.toHaveBeenCalled();
  });

  it("uses the reset wording when the session has ended while the reset form was open", async () => {
    getAuthState.mockResolvedValue({ status: "unauthenticated" });
    expect(await setPassword(null, form({ ...good, mode: "reset" }))).toEqual({
      fieldErrors: {},
      formError: resetLinkInvalid,
    });
    // ... and the invitation wording for the invitation form, or without a mode.
    expect(await setPassword(null, form({ ...good, mode: "invite" }))).toEqual({
      fieldErrors: {},
      formError: linkInvalid,
    });
    expect(await setPassword(null, form(good))).toEqual({
      fieldErrors: {},
      formError: linkInvalid,
    });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("treats `reauthentication_needed` in a reset like an ended recovery session", async () => {
    getAuthState.mockResolvedValue(resetting("backoffice"));
    updateUser.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("reauthentication needed", 400, "reauthentication_needed"),
    });
    expect(await setPassword(null, form(good))).toEqual({
      fieldErrors: {},
      formError: resetLinkInvalid,
    });
    expect(signOut).not.toHaveBeenCalled();
    expect(deleteRows).not.toHaveBeenCalled();
  });

  it("uses the reset wording when Auth says the recovery session has ended", async () => {
    getAuthState.mockResolvedValue(resetting("backoffice"));
    updateUser.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("session missing", 401, "session_not_found"),
    });
    expect(await setPassword(null, form(good))).toEqual({
      fieldErrors: {},
      formError: resetLinkInvalid,
    });
  });

  it("cannot be used by a mode field to get into the reset path: a normal session is refused", async () => {
    getAuthState.mockResolvedValue({
      status: "authenticated",
      user: { id: "u1", email: "x@y.be", fullName: "X", role: "backoffice" },
    });
    await setPassword(null, form({ ...good, mode: "reset" }));
    expect(updateUser).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
    expect(deleteRows).not.toHaveBeenCalled();
  });

  it("clears the failed sign-in attempts of the account after the new password (K12), last of all", async () => {
    getAuthState.mockResolvedValue(resetting("technician"));
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/my-tasks");
    expect(clearFailedLoginsOfAccount).toHaveBeenCalledTimes(1);
    // Auth gave no other address here: only the address of the profile (a list, issue #141).
    expect(clearFailedLoginsOfAccount).toHaveBeenCalledWith(["sofie@frisair.be", undefined]);
    expect(updateUser.mock.invocationCallOrder[0]).toBeLessThan(
      clearFailedLoginsOfAccount.mock.invocationCallOrder[0]!,
    );
  });

  it("also clears the attempts on the address of Supabase Auth when it differs from the profile (issue #141)", async () => {
    getAuthState.mockResolvedValue(resetting("technician"));
    updateUser.mockResolvedValue({
      data: { user: { email: "s.peeters@frisair.be" } },
      error: null,
    });
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/my-tasks");
    expect(clearFailedLoginsOfAccount).toHaveBeenCalledWith([
      "sofie@frisair.be",
      "s.peeters@frisair.be",
    ]);
  });

  it("does not clear anything when the password is refused or a later step fails", async () => {
    getAuthState.mockResolvedValue(resetting("backoffice"));
    updateUser.mockResolvedValue(sameResponse);
    await setPassword(null, form(good));
    updateUser.mockResolvedValue({ data: { user: {} }, error: null });
    signOut.mockResolvedValue({ error: new AuthApiError("down", 500, "unexpected_failure") });
    await setPassword(null, form(good));
    expect(clearFailedLoginsOfAccount).not.toHaveBeenCalled();
  });

  it("still goes home when clearing the attempts fails: the password is changed already", async () => {
    getAuthState.mockResolvedValue(resetting("backoffice"));
    clearFailedLoginsOfAccount.mockRejectedValue(new Error("database down"));
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/tasks");
    expect(consoleError).toHaveBeenCalledWith("Clearing sign-in attempts failed:", "Error");
  });

  it("leaves an invitation session alone: it ends no other sessions and accepts `same_password`", async () => {
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/my-tasks");
    expect(signOut).not.toHaveBeenCalled();
    expect(deleteRows).not.toHaveBeenCalled();
    // An invitation has no sign-in attempts to clear (ADR-0005, K12).
    expect(clearFailedLoginsOfAccount).not.toHaveBeenCalled();

    updateUser.mockResolvedValue(sameResponse);
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/my-tasks");
  });
});

describe("cancelPasswordReset", () => {
  const resetting = {
    status: "reset-pending" as const,
    sessionId: "s1",
    user: { id: "u1", email: "sofie@frisair.be", fullName: "Sofie Peeters", role: "backoffice" },
  };

  it("ends the session, deletes the row of this session only and goes to the login page", async () => {
    getAuthState.mockResolvedValue(resetting);
    await expect(cancelPasswordReset()).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(deleteRows).toHaveBeenCalledTimes(1);
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(cookieStore.delete).toHaveBeenCalledWith(
      expect.objectContaining({ name: "sb-local-auth-token", path: "/" }),
    );
    // First the session, then the row: an expired or cancelled row of a living session would free it.
    expect(signOut.mock.invocationCallOrder[0]).toBeLessThan(
      deleteRows.mock.invocationCallOrder[0],
    );
  });

  it.each([
    ["returns an error", () => signOut.mockResolvedValue({ error: new Error("auth unreachable") })],
    ["throws", () => signOut.mockRejectedValue(new Error("auth down"))],
  ])(
    "keeps the row when the sign-out %s: the session may still be alive (issue #41)",
    async (_name, failSignOut) => {
      getAuthState.mockResolvedValue(resetting);
      failSignOut();
      await expect(cancelPasswordReset()).rejects.toThrow("NEXT_REDIRECT:/login");
      expect(deleteRows).not.toHaveBeenCalled();
      expect(cookieStore.delete).toHaveBeenCalledWith(
        expect.objectContaining({ name: "sb-local-auth-token", path: "/" }),
      );
    },
  );

  it.each([
    ["a normal session", { status: "authenticated", user: { id: "u1", role: "backoffice" } }],
    ["no session", { status: "unauthenticated" }],
    ["an expired recovery session", { status: "reset-expired", sessionId: "s1" }],
  ])("deletes no row for %s, but still signs this browser out", async (_name, state) => {
    getAuthState.mockResolvedValue(state);
    await expect(cancelPasswordReset()).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(deleteRows).not.toHaveBeenCalled();
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("always signs out, also when the database or Auth fail", async () => {
    getAuthState.mockResolvedValue(resetting);
    deleteRows.mockRejectedValue(new Error("db down"));
    signOut.mockRejectedValue(new Error("auth down"));
    await expect(cancelPasswordReset()).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(cookieStore.delete).toHaveBeenCalledWith(
      expect.objectContaining({ name: "sb-local-auth-token", path: "/" }),
    );

    getAuthState.mockRejectedValue(new Error("db down"));
    await expect(cancelPasswordReset()).rejects.toThrow("NEXT_REDIRECT:/login");
  });
});

describe("setPassword: the audit log (ADR-0007)", () => {
  it("notes an invitation password inside the transaction of the profile change", async () => {
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/my-tasks");
    expect(audit.record).toHaveBeenCalledWith(fakeDb.current, {
      action: "password_set",
      outcome: "success",
      actorId: "u1",
      objectId: "u1",
      details: { mode: "invite" },
    });
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });

  it("does not report success when the audit write of an invitation fails", async () => {
    audit.record.mockRejectedValue(new Error("audit down"));
    expect(await setPassword(null, form(good))).toEqual({ fieldErrors: {}, formError: technical });
  });

  it("notes a reset password after the rows are cleaned, best effort", async () => {
    getAuthState.mockResolvedValue({
      status: "reset-pending",
      sessionId: "s1",
      user: { id: "u1", email: "sofie@frisair.be", fullName: "Sofie", role: "backoffice" },
    });
    await expect(setPassword(null, form(good))).rejects.toThrow("NEXT_REDIRECT:/tasks");
    expect(audit.tryRecord).toHaveBeenCalledWith(fakeDb.current, {
      action: "password_set",
      outcome: "success",
      actorId: "u1",
      objectId: "u1",
      details: { mode: "reset" },
    });
    expect(audit.record).not.toHaveBeenCalled();
    expect(JSON.stringify(audit.tryRecord.mock.calls)).not.toContain("een-goed-wachtwoord");
  });

  it("notes nothing when the password was not changed", async () => {
    updateUser.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("weak", 422, "weak_password"),
    });
    await setPassword(null, form(good));
    expect(audit.record).not.toHaveBeenCalled();
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });
});
