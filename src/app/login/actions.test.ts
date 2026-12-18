import { beforeEach, describe, expect, it, vi } from "vitest";

// Neither module may load for real in a unit test: `server-only` throws outside a server
// bundle and the database client needs DATABASE_URL.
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

// `verifier` checks the password without cookies; `server` writes the session to the cookies.
const signInWithPassword = vi.fn();
const verifierSignOut = vi.fn();
const setSession = vi.fn();
const findProfile = vi.fn();

vi.mock("@/lib/supabase/credentials", () => ({
  createSupabaseCredentialsClient: () => ({
    auth: { signInWithPassword, signOut: verifierSignOut },
  }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { setSession } }),
}));
vi.mock("@/db/client", () => ({
  getDb: () => ({ query: { profiles: { findFirst: findProfile } } }),
}));
// Correcting the block of an account (issue #62) has its own tests (`ban-repair.test.ts`); here
// only when the sign-in asks for it, and that it never changes what the visitor sees.
const repairAuthBan = vi.fn();
const findAuthUserByEmail = vi.fn();
vi.mock("@/lib/technicians/ban-repair", () => ({
  repairAuthBan: (...args: unknown[]) => repairAuthBan(...args),
}));
vi.mock("@/lib/technicians/auth-users", () => ({
  findAuthUserByEmail: (...args: unknown[]) => findAuthUserByEmail(...args),
}));
// The counter of ADR-0005 is tested on its own (`attempt-limiter.db.test.ts`, `attempt-rules.test.ts`);
// here only what the action does with its answers.
const beginLoginAttempt = vi.fn();
const clearLoginAttempts = vi.fn();
const releaseLoginAttempt = vi.fn();
const noteFailedLogin = vi.fn();
const getClientIp = vi.fn();
vi.mock("@/lib/auth/attempt-limiter", () => ({
  beginLoginAttempt: (...args: unknown[]) => beginLoginAttempt(...args),
  clearLoginAttempts: (...args: unknown[]) => clearLoginAttempts(...args),
  releaseLoginAttempt: (...args: unknown[]) => releaseLoginAttempt(...args),
  noteFailedLogin: (...args: unknown[]) => noteFailedLogin(...args),
  getClientIp: (...args: unknown[]) => getClientIp(...args),
}));
// `after` callbacks are collected, not run: a test runs them with `runAfterResponse()`, so it can
// tell what happened before the answer and what only after it.
const afterCallbacks: Array<() => unknown> = [];
vi.mock("next/server", () => ({
  after: (callback: () => unknown) => {
    afterCallbacks.push(callback);
  },
}));
async function runAfterResponse(): Promise<void> {
  for (const callback of afterCallbacks.splice(0)) {
    await callback();
  }
}
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
}));

import { AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js";

import { AuthTimeoutError } from "@/lib/technicians/ban";

import { login } from "./actions";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  return data;
}

const session = { access_token: "access-1", refresh_token: "refresh-1" };
const credentials = { email: "kevin@frisair.be", password: "geheim-wachtwoord" };
const IP = "203.0.113.7";
const attempt = { id: "a1", email: credentials.email, ip: IP };
const noBlocks = { accountAndIp: null, account: null, ip: null };
const TOO_MANY = "Te veel pogingen. Probeer het over enkele minuten opnieuw.";

beforeEach(() => {
  vi.resetAllMocks();
  afterCallbacks.length = 0;
  verifierSignOut.mockResolvedValue({ error: null });
  setSession.mockResolvedValue({ error: null });
  getClientIp.mockResolvedValue(IP);
  beginLoginAttempt.mockResolvedValue({ allowed: true, attempt });
  clearLoginAttempts.mockResolvedValue(undefined);
  releaseLoginAttempt.mockResolvedValue(undefined);
  repairAuthBan.mockResolvedValue("consistent");
  findAuthUserByEmail.mockResolvedValue({ id: "u1", invitedByApp: true });
});

describe("login: validation", () => {
  it("asks for both fields when the form is empty, without calling Supabase", async () => {
    const state = await login(null, form({ email: "", password: "" }));
    expect(state).toEqual({
      email: "",
      fieldErrors: { email: "Vul je e-mailadres in.", password: "Vul je wachtwoord in." },
    });
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("keeps the typed e-mail address when only the password is missing", async () => {
    const state = await login(null, form({ email: "kevin@frisair.be", password: "" }));
    expect(state).toEqual({
      email: "kevin@frisair.be",
      fieldErrors: { password: "Vul je wachtwoord in." },
    });
  });

  it("refuses absurdly long input without calling Supabase", async () => {
    const state = await login(
      null,
      form({ email: `${"a".repeat(321)}@x.be`, password: "p".repeat(1025) }),
    );
    expect(state?.fieldErrors).toEqual({
      email: "Dit e-mailadres is te lang.",
      password: "Dit wachtwoord is te lang.",
    });
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("treats missing form fields like empty ones", async () => {
    const state = await login(null, new FormData());
    expect(state?.fieldErrors).toEqual({
      email: "Vul je e-mailadres in.",
      password: "Vul je wachtwoord in.",
    });
  });
});

describe("login: correcting a block of Auth that disagrees with the database (issue #62)", () => {
  const mismatch = "Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw.";
  const banned = {
    data: { user: null, session: null },
    error: new AuthApiError("User is banned", 400, "user_banned"),
  };

  it("checks an account that Auth blocks against the database only after the response, and shows the general message", async () => {
    signInWithPassword.mockResolvedValue(banned);
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(mismatch);
    expect(noteFailedLogin).toHaveBeenCalledTimes(1);
    // Nothing happened inside the request: the answer cannot be slower for this account.
    expect(findAuthUserByEmail).not.toHaveBeenCalled();
    expect(repairAuthBan).not.toHaveBeenCalled();

    await runAfterResponse();
    expect(findAuthUserByEmail).toHaveBeenCalledWith(expect.anything(), credentials.email);
    expect(repairAuthBan).toHaveBeenCalledWith(expect.anything(), "u1", true);
  });

  it("gives a blocked account the same answer with a wrong and with the right password", async () => {
    // Auth says `user_banned` before it looks at the password, so both look the same here.
    signInWithPassword.mockResolvedValue(banned);
    const wrong = await login(null, form({ ...credentials, password: "een-verkeerd-wachtwoord" }));
    const right = await login(null, form(credentials));
    expect(wrong).toEqual({ ...right, email: wrong?.email });
    expect(wrong?.formError).toBe(mismatch);
    expect(repairAuthBan).not.toHaveBeenCalled();
  });

  it("checks a switched-off technician that Auth let in after the response, and shows the general message", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" }, session },
      error: null,
    });
    findProfile.mockResolvedValue({ id: "u1", role: "technician", isActive: false });
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(mismatch);
    expect(repairAuthBan).not.toHaveBeenCalled();
    expect(setSession).not.toHaveBeenCalled();

    await runAfterResponse();
    expect(repairAuthBan).toHaveBeenCalledWith(expect.anything(), "u1", false);
  });

  it.each([
    ["invalid credentials", { code: "invalid_credentials", status: 400 }],
    ["a rate limit of Auth", { code: "over_request_rate_limit", status: 429 }],
  ])("does not look at the block when Auth answers %s", async (_name, { code, status }) => {
    signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: new AuthApiError("no", status, code),
    });
    await login(null, form(credentials));
    await runAfterResponse();
    expect(findAuthUserByEmail).not.toHaveBeenCalled();
    expect(repairAuthBan).not.toHaveBeenCalled();
  });

  it("does not touch the block of an active technician who signs in normally", async () => {
    signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" }, session }, error: null });
    findProfile.mockResolvedValue({
      id: "u1",
      role: "technician",
      isActive: true,
      invitePending: false,
    });
    await expect(login(null, form(credentials))).rejects.toThrow("NEXT_REDIRECT:/my-tasks");
    await runAfterResponse();
    expect(repairAuthBan).not.toHaveBeenCalled();
  });

  it("does nothing for an unknown profile or an unknown Auth account", async () => {
    signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" }, session }, error: null });
    findProfile.mockResolvedValue(undefined);
    await login(null, form(credentials));
    signInWithPassword.mockResolvedValue(banned);
    findAuthUserByEmail.mockResolvedValue(null);
    await login(null, form(credentials));
    await runAfterResponse();
    expect(repairAuthBan).not.toHaveBeenCalled();
  });

  it("gives the same message, and logs only the kind of error, when looking up the account fails", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    signInWithPassword.mockResolvedValue(banned);
    findAuthUserByEmail.mockRejectedValue(new Error(`database down for ${credentials.email}`));
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(mismatch);
    await runAfterResponse();
    expect(repairAuthBan).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledExactlyOnceWith(
      "Repairing the block of an account failed:",
      "Error",
    );
    expect(releaseLoginAttempt).not.toHaveBeenCalled();
  });

  it("fails safe and logs only the error type when the repair ends in an AuthTimeoutError", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    signInWithPassword.mockResolvedValue(banned);
    repairAuthBan.mockRejectedValue(
      new AuthTimeoutError(new Error(`request for ${credentials.email} timed out`)),
    );
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(mismatch);
    await runAfterResponse();
    expect(consoleError).toHaveBeenCalledExactlyOnceWith(
      "Repairing the block of an account failed:",
      "AuthTimeoutError",
    );
    expect(releaseLoginAttempt).not.toHaveBeenCalled();
  });

  it("gives the same message, and logs only the kind of error, when the repair fails", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    signInWithPassword.mockResolvedValue(banned);
    repairAuthBan.mockRejectedValue(new Error(`Auth down for ${credentials.email}`));
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(mismatch);
    await runAfterResponse();
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(credentials.email);
    expect(releaseLoginAttempt).not.toHaveBeenCalled();
  });
});

describe("login: refused", () => {
  const mismatch = "Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw.";

  it("gives one message for a wrong password and an unknown address", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: new AuthApiError("Invalid login credentials", 400, "invalid_credentials"),
    });
    const state = await login(null, form(credentials));
    expect(state).toEqual({ email: credentials.email, fieldErrors: {}, formError: mismatch });
    expect(findProfile).not.toHaveBeenCalled();
    expect(setSession).not.toHaveBeenCalled();
  });

  it("gives the general message when Supabase reports a blocked user", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: new AuthApiError("User is banned", 400, "user_banned"),
    });
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(mismatch);
  });

  it("refuses a deactivated profile with the general message and removes the session again", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" }, session: session },
      error: null,
    });
    findProfile.mockResolvedValue({ id: "u1", role: "technician", isActive: false });
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(mismatch);
    // The session that was just created is ended, and no cookie was ever written.
    expect(verifierSignOut).toHaveBeenCalledWith({ scope: "local" });
    expect(setSession).not.toHaveBeenCalled();
  });

  it("refuses an invited user who has not chosen a password yet, in the same way", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" }, session: session },
      error: null,
    });
    findProfile.mockResolvedValue({
      id: "u1",
      role: "technician",
      isActive: true,
      invitePending: true,
    });
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(mismatch);
    expect(verifierSignOut).toHaveBeenCalledWith({ scope: "local" });
    expect(setSession).not.toHaveBeenCalled();
  });

  it("refuses a user without a profile in the same way", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" }, session: session },
      error: null,
    });
    findProfile.mockResolvedValue(undefined);
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(mismatch);
    // The session that was just created is ended, and no cookie was ever written.
    expect(verifierSignOut).toHaveBeenCalledWith({ scope: "local" });
    expect(setSession).not.toHaveBeenCalled();
  });

  it("shows the technical message when Auth cannot be reached", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: new AuthRetryableFetchError("fetch failed", 0),
    });
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(
      "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    );
  });

  it("asks to wait when Auth rate-limits (never 'does not match')", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: new AuthApiError("Too many requests", 429, "over_request_rate_limit"),
    });
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(TOO_MANY);
  });

  it("shows the technical message when Auth answers with a server error", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: new AuthApiError("Internal error", 500, "unexpected_failure"),
    });
    const state = await login(null, form(credentials));
    expect(state?.formError).toContain("Dat is niet gelukt.");
  });

  it("shows the technical message when something throws, and keeps the address", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    signInWithPassword.mockRejectedValue(new Error(`boom for ${credentials.email}`));
    const state = await login(null, form(credentials));
    expect(state).toEqual({
      email: credentials.email,
      fieldErrors: {},
      formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
    // Only the error type is logged, never its message (it could contain the address).
    expect(log).toHaveBeenCalledWith("Login failed unexpectedly:", "Error");
    log.mockRestore();
  });
});

describe("login: success", () => {
  it.each([
    ["technician", "/my-tasks"],
    ["backoffice", "/tasks"],
  ] as const)("sends a %s to %s", async (role, path) => {
    signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" }, session: session },
      error: null,
    });
    findProfile.mockResolvedValue({ id: "u1", role, isActive: true });
    await expect(login(null, form(credentials))).rejects.toThrow(`NEXT_REDIRECT:${path}`);
    expect(signInWithPassword).toHaveBeenCalledWith(credentials);
    // Only an allowed login writes the session to the cookies.
    expect(setSession).toHaveBeenCalledWith({
      access_token: "access-1",
      refresh_token: "refresh-1",
    });
  });

  it("shows the technical message when the session cannot be stored", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" }, session },
      error: null,
    });
    findProfile.mockResolvedValue({ id: "u1", role: "technician", isActive: true });
    setSession.mockResolvedValue({ error: new Error("nope") });
    const state = await login(null, form(credentials));
    expect(state?.formError).toContain("Dat is niet gelukt.");
    // The session that was created at the Auth server is ended again (issue #38).
    expect(verifierSignOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("ends the Auth session when storing it in the cookies throws", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" }, session }, error: null });
    findProfile.mockResolvedValue({ id: "u1", role: "technician", isActive: true });
    setSession.mockRejectedValue(new Error("cookies unavailable"));
    const state = await login(null, form(credentials));
    expect(state?.formError).toContain("Dat is niet gelukt.");
    expect(verifierSignOut).toHaveBeenCalledWith({ scope: "local" });
    log.mockRestore();
  });

  it("ends the Auth session when the profile query fails after a right password", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" }, session }, error: null });
    findProfile.mockRejectedValue(new Error("database down"));
    const state = await login(null, form(credentials));
    expect(state?.formError).toContain("Dat is niet gelukt.");
    expect(verifierSignOut).toHaveBeenCalledTimes(1);
    expect(verifierSignOut).toHaveBeenCalledWith({ scope: "local" });
    expect(setSession).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it("still shows the technical message when ending the Auth session fails too", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" }, session }, error: null });
    findProfile.mockRejectedValue(new Error("database down"));
    verifierSignOut.mockRejectedValue(new Error("auth down"));
    const state = await login(null, form(credentials));
    expect(state?.formError).toContain("Dat is niet gelukt.");
    log.mockRestore();
  });

  it("logs the kind of error when ending the Auth session returns an error instead of throwing", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" }, session }, error: null });
    findProfile.mockRejectedValue(new Error("database down"));
    // auth-js hands network and 5xx errors back as `{ error }`.
    verifierSignOut.mockResolvedValue({
      error: Object.assign(new Error("boom for yana@frisair.be"), {
        name: "AuthRetryableFetchError",
      }),
    });
    await login(null, form(credentials));
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).toContain("Ending an unused sign-in session failed");
    expect(logged).toContain("AuthRetryableFetchError");
    expect(logged).not.toContain("yana");
    log.mockRestore();
  });

  it.each([
    ["throws", () => verifierSignOut.mockRejectedValue(new Error("auth down"))],
    [
      "returns an error",
      () => verifierSignOut.mockResolvedValue({ error: new Error("auth down") }),
    ],
  ])(
    "gives the same message for a deactivated profile when ending the session %s (issue #172)",
    async (_how, failSignOut) => {
      const mismatch = "Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw.";
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" }, session }, error: null });
      findProfile.mockResolvedValue({ id: "u1", role: "technician", isActive: false });
      failSignOut();
      // Not the technical message: that would tell a stranger that the password was right.
      const state = await login(null, form(credentials));
      expect(state?.formError).toBe(mismatch);
      expect(setSession).not.toHaveBeenCalled();
      log.mockRestore();
    },
  );

  it("never ends the session of a successful login", async () => {
    signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" }, session }, error: null });
    findProfile.mockResolvedValue({ id: "u1", role: "technician", isActive: true });
    await expect(login(null, form(credentials))).rejects.toThrow("NEXT_REDIRECT");
    expect(verifierSignOut).not.toHaveBeenCalled();
  });

  it("trims the e-mail address before signing in", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" }, session: session },
      error: null,
    });
    findProfile.mockResolvedValue({ id: "u1", role: "technician", isActive: true });
    await expect(
      login(null, form({ email: "  kevin@frisair.be  ", password: credentials.password })),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(signInWithPassword).toHaveBeenCalledWith(credentials);
  });
});

describe("login: limit on attempts (ADR-0005)", () => {
  const mismatch = "Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw.";
  const wrongPassword = {
    data: { user: null, session: null },
    error: new AuthApiError("Invalid login credentials", 400, "invalid_credentials"),
  };

  it("counts the attempt with the normalised address and the IP address of the visitor", async () => {
    signInWithPassword.mockResolvedValue(wrongPassword);
    await login(null, form({ email: "  Kevin@FrisAir.be ", password: credentials.password }));
    expect(beginLoginAttempt).toHaveBeenCalledWith("kevin@frisair.be", IP);
  });

  it("does not call Supabase when the limit is reached, and says 'te veel pogingen'", async () => {
    beginLoginAttempt.mockResolvedValue({ allowed: false, blocks: noBlocks });
    const state = await login(null, form(credentials));
    expect(state).toEqual({ email: credentials.email, fieldErrors: {}, formError: TOO_MANY });
    // Not even for the right password: otherwise a block could be got around by guessing on.
    expect(signInWithPassword).not.toHaveBeenCalled();
    expect(findProfile).not.toHaveBeenCalled();
    expect(setSession).not.toHaveBeenCalled();
  });

  it("gives an identical answer for a known and an unknown address", async () => {
    beginLoginAttempt.mockResolvedValue({ allowed: false, blocks: noBlocks });
    const known = await login(null, form(credentials));
    const unknown = await login(null, form({ ...credentials, email: "bestaat-niet@frisair.be" }));
    expect(unknown?.formError).toBe(known?.formError);
    expect(unknown).toEqual({ ...known, email: "bestaat-niet@frisair.be" });
  });

  it("never mentions how long or how many, and never tells that the account exists", async () => {
    beginLoginAttempt.mockResolvedValue({ allowed: false, blocks: noBlocks });
    const state = await login(null, form(credentials));
    expect(state?.formError).not.toMatch(/\d|account|geblokkeerd|minuten\s+\d/i);
  });

  it("keeps a wrong password as a failed attempt", async () => {
    signInWithPassword.mockResolvedValue(wrongPassword);
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(mismatch);
    expect(noteFailedLogin).toHaveBeenCalledTimes(1);
    expect(releaseLoginAttempt).not.toHaveBeenCalled();
    expect(clearLoginAttempts).not.toHaveBeenCalled();
  });

  it("keeps a deactivated account with the right password as a failed attempt", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" }, session },
      error: null,
    });
    findProfile.mockResolvedValue({ id: "u1", role: "technician", isActive: false });
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(mismatch);
    expect(noteFailedLogin).toHaveBeenCalledTimes(1);
    expect(clearLoginAttempts).not.toHaveBeenCalled();
  });

  it("does not count a limit of Supabase itself, or a technical problem", async () => {
    signInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: new AuthApiError("Too many requests", 429, "over_request_rate_limit"),
    });
    await login(null, form(credentials));
    signInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: new AuthRetryableFetchError("fetch failed", 0),
    });
    await login(null, form(credentials));
    expect(releaseLoginAttempt).toHaveBeenCalledTimes(2);
    expect(releaseLoginAttempt).toHaveBeenCalledWith(attempt);
    expect(noteFailedLogin).not.toHaveBeenCalled();
  });

  it("does not count an unexpected error, and shows the technical message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    signInWithPassword.mockRejectedValue(new Error("boom"));
    const state = await login(null, form(credentials));
    expect(state?.formError).toContain("Dat is niet gelukt.");
    expect(releaseLoginAttempt).toHaveBeenCalledWith(attempt);
  });

  it("shows the technical message, and does not call Supabase, when the counter fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    beginLoginAttempt.mockRejectedValue(new Error("database down"));
    const state = await login(null, form(credentials));
    expect(state?.formError).toContain("Dat is niet gelukt.");
    // Fails closed: without a counter nobody is let through.
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("forgets the failed attempts of this account and IP address after a successful sign-in", async () => {
    signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" }, session },
      error: null,
    });
    findProfile.mockResolvedValue({ id: "u1", role: "technician", isActive: true });
    await expect(login(null, form(credentials))).rejects.toThrow("NEXT_REDIRECT:/my-tasks");
    expect(clearLoginAttempts).toHaveBeenCalledWith(attempt);
    expect(noteFailedLogin).not.toHaveBeenCalled();
  });

  it("still signs in when forgetting the old attempts fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" }, session },
      error: null,
    });
    findProfile.mockResolvedValue({ id: "u1", role: "technician", isActive: true });
    clearLoginAttempts.mockRejectedValue(new Error("database down"));
    await expect(login(null, form(credentials))).rejects.toThrow("NEXT_REDIRECT:/my-tasks");
  });

  it("answers something that is no e-mail address like a wrong password, without storing it or asking Supabase", async () => {
    const state = await login(null, form({ email: "kevin", password: credentials.password }));
    expect(state?.formError).toBe(mismatch);
    expect(beginLoginAttempt).not.toHaveBeenCalled();
    expect(signInWithPassword).not.toHaveBeenCalled();
  });
});

describe("login: the audit log (ADR-0007)", () => {
  const wrongPassword = {
    data: { user: null, session: null },
    error: new AuthApiError("Invalid login credentials", 400, "invalid_credentials"),
  };
  const right = { data: { user: { id: "u1" }, session }, error: null };

  it("notes a failed login without address, IP address or password", async () => {
    signInWithPassword.mockResolvedValue(wrongPassword);
    await login(null, form(credentials));
    expect(audit.tryRecord).toHaveBeenCalledTimes(1);
    expect(audit.tryRecord).toHaveBeenCalledWith(expect.anything(), {
      action: "login_failed",
      outcome: "refused",
      details: { reason: "invalid_credentials" },
    });
    const noted = JSON.stringify(audit.tryRecord.mock.calls);
    expect(noted).not.toContain(credentials.email);
    expect(noted).not.toContain(credentials.password);
    expect(noted).not.toContain(IP);
  });

  it("notes a right password on a deactivated profile as login_refused_inactive", async () => {
    signInWithPassword.mockResolvedValue(right);
    findProfile.mockResolvedValue({ id: "u1", role: "technician", isActive: false });
    await login(null, form(credentials));
    expect(audit.tryRecord).toHaveBeenCalledWith(expect.anything(), {
      action: "login_refused_inactive",
      outcome: "refused",
      actorId: "u1",
      objectId: "u1",
    });
  });

  it.each([
    ["no profile", undefined],
    ["a pending invitation", { id: "u1", role: "technician", isActive: true, invitePending: true }],
  ])("notes %s as an ordinary failed login", async (_name, profile) => {
    signInWithPassword.mockResolvedValue(right);
    findProfile.mockResolvedValue(profile);
    await login(null, form(credentials));
    expect(audit.tryRecord).toHaveBeenCalledWith(expect.anything(), {
      action: "login_failed",
      outcome: "refused",
      details: { reason: "invalid_credentials" },
    });
  });

  it("notes a successful login with the role only, after the session is stored", async () => {
    signInWithPassword.mockResolvedValue(right);
    findProfile.mockResolvedValue({ id: "u1", role: "backoffice", isActive: true });
    await expect(login(null, form(credentials))).rejects.toThrow("NEXT_REDIRECT:/tasks");
    expect(audit.tryRecord).toHaveBeenCalledWith(expect.anything(), {
      action: "login_succeeded",
      outcome: "success",
      actorId: "u1",
      objectId: "u1",
      details: { role: "backoffice" },
    });
    expect(setSession.mock.invocationCallOrder[0]).toBeLessThan(
      audit.tryRecord.mock.invocationCallOrder[0],
    );
  });

  it("notes a block through the once-per-block writer, and nothing else", async () => {
    const blocks = { ...noBlocks, account: new Date("2026-01-01T10:00:00Z") };
    beginLoginAttempt.mockResolvedValue({ allowed: false, blocks });
    const state = await login(null, form(credentials));
    expect(state?.formError).toBe(TOO_MANY);
    expect(audit.blocked).toHaveBeenCalledWith(expect.anything(), blocks);
    expect(audit.tryRecord).not.toHaveBeenCalled();
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("notes nothing for a form that fails validation", async () => {
    await login(null, form({ email: "", password: "" }));
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });
});
