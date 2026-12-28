import {
  AuthApiError,
  AuthRetryableFetchError,
  AuthSessionMissingError,
} from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ACTIONS, MESSAGES } from "../../e2e/support/authorization-matrix";

/**
 * Every Server Action is a public endpoint: anybody can post to it with a forged form. This test
 * calls every action of the matrix (`e2e/support/authorization-matrix.ts`, kept complete by
 * `authorization-matrix.test.ts`) in every state a caller can be in, with a fully valid forged
 * form, and proves two things:
 * - a caller that is not allowed gets the refusal that belongs to their state, and the action
 *   touches nothing: no write, no read beyond the two lookups of `getAuthState`, no admin
 *   client, and nothing about the caller or the form comes back in the answer;
 * - a caller that is allowed does get past the check (the action goes on to the data).
 *
 * The real `getAuthState` and `requireRole` run; only the edges are replaced: the Supabase
 * clients and the database. The end-to-end test `e2e/authorization-matrix.spec.ts` does the same
 * against the running application, with the real action ids.
 */

vi.mock("server-only", () => ({}));

const h = vi.hoisted(() => {
  const calls: string[] = [];
  const mock = {
    calls,
    profile: undefined as Record<string, unknown> | undefined,
    recovery: [] as { sessionId: string; verifiedAt: Date }[],
    /** When the session of the request was created (`auth.sessions.created_at`). */
    sessionStartedAt: new Date() as Date | null,
    getUser: vi.fn(),
    getClaims: vi.fn(),
    signOut: vi.fn(),
    updateUser: vi.fn(),
    setSession: vi.fn(),
    verifyOtp: vi.fn(),
    signInWithPassword: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    /** What the counter of ADR-0005 answers (see the mock below). */
    loginAllowed: true,
    resetAllowed: true,
    adminCreated: vi.fn(),
    afterTasks: [] as (() => Promise<void>)[],
    /** The codes of the refusals that were offered to the audit log (see the mock below). */
    denied: [] as string[],
  };
  return mock;
});

/** What the fake database answers to anything: an awaited chain gives the rows. */
function chain(rows: unknown[]): unknown {
  const proxy: unknown = new Proxy(() => undefined, {
    get: (_target, property) =>
      property === "then" ? (resolve: (value: unknown) => void) => resolve(rows) : () => proxy,
    apply: () => proxy,
  });
  return proxy;
}

vi.mock("@/db/client", () => ({
  getDb: () => ({
    query: {
      profiles: {
        findFirst: async () => {
          h.calls.push("findFirst");
          return h.profile;
        },
      },
    },
    select: () => {
      h.calls.push("select");
      return chain(h.recovery);
    },
    insert: () => {
      h.calls.push("insert");
      throw new Error("fake db: insert");
    },
    update: () => {
      h.calls.push("update");
      throw new Error("fake db: update");
    },
    delete: () => {
      h.calls.push("delete");
      throw new Error("fake db: delete");
    },
    execute: async () => {
      h.calls.push("execute");
      // The one legitimate use: a reset reads the database clock before it changes anything
      // (issue #40). Every other caller is checked through `touched()`, which records the call.
      return [{ ms: 0 }];
    },
    transaction: async () => {
      h.calls.push("transaction");
      throw new Error("fake db: transaction");
    },
  }),
}));
// The audit log has its own tests (`src/lib/audit`, `src/db/audit-events.db.test.ts`). Here it only
// notes that a refusal was offered to it, so `h.calls` keeps showing what the actions do to the
// data of the application itself, and the writes of the log do not count as "touching" data.
// The start of the session has its own tests (`session-started.test.ts`, `session-started.db.test.ts`).
// It is a lookup of `getAuthState`, like the profile: it is recorded as its own kind of call, which
// `touched()` does not count as touching data.
vi.mock("@/lib/auth/session-started", () => ({
  readSessionStartedAt: async () => {
    h.calls.push("sessionStart");
    return h.sessionStartedAt;
  },
}));
vi.mock("@/lib/audit", () => ({
  recordAuditEvent: async () => undefined,
  recordAuditEvents: async () => undefined,
  tryRecordAuditEvent: async () => undefined,
  tryRecordLoginBlocked: async () => undefined,
  tryRecordPasswordResetRefused: async () => undefined,
  recordAccessDenied: async (_db: unknown, error: { code: string }) => {
    h.denied.push(error.code);
  },
}));
// The counter of ADR-0005 has its own tests (`attempt-limiter.db.test.ts`). Here it only answers, so
// `h.calls` keeps showing what the actions do to the data of the application itself.
vi.mock("@/lib/auth/attempt-limiter", () => ({
  getClientIp: async () => "203.0.113.7",
  beginLoginAttempt: async (email: string, ip: string) =>
    h.loginAllowed
      ? { allowed: true, attempt: { id: "a1", email, ip } }
      : { allowed: false, blocks: { accountAndIp: null, account: null, ip: null } },
  clearLoginAttempts: async () => undefined,
  releaseLoginAttempt: async () => undefined,
  noteFailedLogin: () => undefined,
  reservePasswordResetRequest: async () => ({ allowed: h.resetAllowed }),
  clearFailedLoginsOfAccount: async () => undefined,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: {
      getUser: h.getUser,
      getClaims: h.getClaims,
      signOut: h.signOut,
      updateUser: h.updateUser,
      setSession: h.setSession,
      verifyOtp: h.verifyOtp,
    },
  }),
}));
vi.mock("@/lib/supabase/credentials", () => ({
  createSupabaseCredentialsClient: () => ({
    auth: {
      signInWithPassword: h.signInWithPassword,
      signOut: h.signOut,
      resetPasswordForEmail: h.resetPasswordForEmail,
    },
  }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => {
    h.adminCreated();
    throw new Error("fake admin client");
  },
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [], delete: () => undefined, set: () => undefined }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("next/server", () => ({
  after: (task: () => Promise<void>) => {
    h.afterTasks.push(task);
  },
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
}));

// ---------------------------------------------------------------------------------------------
// The states a caller can be in
// ---------------------------------------------------------------------------------------------

const PROFILE_NAME = "Geheim Profielnaam";
const PROFILE_EMAIL = "geheim.profiel@example.com";
const baseProfile = {
  id: "11111111-1111-4111-8111-111111111111",
  email: PROFILE_EMAIL,
  fullName: PROFILE_NAME,
  role: "technician",
  isActive: true,
  invitePending: false,
  inviteVerifiedAt: null,
  createdAt: new Date("2026-11-24T08:00:00Z"),
  deactivatedAt: null,
};
const SESSION = "5e5510a9-0000-4000-8000-000000000001";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

type Scenario = {
  name: string;
  /** Which of the four refusal kinds the matrix expects, or `pass` for a signed-in user of this role. */
  setup: () => void;
  /** The role this scenario is a fully signed-in user of, if any. */
  role?: "backoffice" | "technician";
  /** What a role-bound action must answer for this scenario when the role is wrong. */
  refusal?: string;
  /** Whether `setPassword` accepts this scenario (only the two restricted sessions). */
  mayChoosePassword?: boolean;
};

function signedIn(profile: Record<string, unknown>) {
  h.getUser.mockResolvedValue({ data: { user: { id: profile.id } }, error: null });
  h.profile = profile;
}

const scenarios: Scenario[] = [
  {
    name: "no session",
    refusal: MESSAGES.signedOut,
    setup: () => {
      h.getUser.mockResolvedValue({ data: { user: null }, error: new AuthSessionMissingError() });
    },
  },
  {
    name: "Auth unreachable",
    refusal: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    setup: () => {
      h.getUser.mockResolvedValue({
        data: { user: null },
        error: new AuthRetryableFetchError("unreachable", 0),
      });
    },
  },
  {
    name: "technician",
    role: "technician",
    setup: () => signedIn({ ...baseProfile, role: "technician" }),
  },
  {
    name: "backoffice",
    role: "backoffice",
    setup: () => signedIn({ ...baseProfile, role: "backoffice" }),
  },
  {
    name: "deactivated profile",
    refusal: MESSAGES.disabled,
    setup: () => signedIn({ ...baseProfile, isActive: false, deactivatedAt: new Date() }),
  },
  {
    name: "blocked Auth account",
    refusal: MESSAGES.disabled,
    setup: () => {
      h.getUser.mockResolvedValue({
        data: { user: null },
        error: new AuthApiError("banned", 403, "user_banned"),
      });
    },
  },
  {
    name: "Auth account without profile",
    refusal: MESSAGES.disabled,
    setup: () => {
      h.getUser.mockResolvedValue({ data: { user: { id: "x" } }, error: null });
      h.profile = undefined;
    },
  },
  {
    name: "session older than 7 days",
    refusal: "Je sessie is verlopen. Meld je opnieuw aan.",
    setup: () => {
      signedIn({ ...baseProfile, role: "backoffice" });
      h.sessionStartedAt = new Date(Date.now() - 7 * DAY - HOUR);
    },
  },
  {
    name: "invited, no password yet",
    refusal: MESSAGES.signedOut,
    mayChoosePassword: true,
    setup: () => signedIn({ ...baseProfile, invitePending: true, inviteVerifiedAt: new Date() }),
  },
  {
    name: "invitation older than 24 hours",
    refusal: "De link is verlopen. Vraag kantoor om een nieuwe uitnodiging.",
    setup: () =>
      signedIn({
        ...baseProfile,
        invitePending: true,
        inviteVerifiedAt: new Date(Date.now() - 25 * HOUR),
      }),
  },
  {
    name: "recovery session (wachtwoord vergeten)",
    refusal: MESSAGES.signedOut,
    mayChoosePassword: true,
    setup: () => {
      signedIn({ ...baseProfile, role: "backoffice" });
      h.recovery = [{ sessionId: SESSION, verifiedAt: new Date() }];
      h.getClaims.mockResolvedValue({ data: { claims: { session_id: SESSION } }, error: null });
    },
  },
  {
    name: "recovery session older than 24 hours",
    refusal: "De link is verlopen. Vraag een nieuwe link aan.",
    setup: () => {
      signedIn({ ...baseProfile, role: "backoffice" });
      h.recovery = [{ sessionId: SESSION, verifiedAt: new Date(Date.now() - 25 * HOUR) }];
      h.getClaims.mockResolvedValue({ data: { claims: { session_id: SESSION } }, error: null });
    },
  },
];

beforeEach(() => {
  h.calls.length = 0;
  h.denied.length = 0;
  h.afterTasks.length = 0;
  h.loginAllowed = true;
  h.resetAllowed = true;
  h.profile = undefined;
  h.recovery = [];
  h.sessionStartedAt = new Date();
  for (const fn of [
    h.getUser,
    h.getClaims,
    h.signOut,
    h.updateUser,
    h.setSession,
    h.verifyOtp,
    h.signInWithPassword,
    h.resetPasswordForEmail,
    h.adminCreated,
  ]) {
    fn.mockReset();
  }
  h.signOut.mockResolvedValue({ error: null });
  // A normal session: the verified token names its session. Scenarios may replace this.
  h.getClaims.mockResolvedValue({ data: { claims: { session_id: SESSION } }, error: null });
  h.updateUser.mockResolvedValue({ data: { user: {} }, error: null });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  vi.stubEnv("SITE_URL", "http://localhost:3000");
});

/** What the action did to the data, beyond the two lookups that `getAuthState` makes. */
function touched(): string[] {
  const count = (name: string) => h.calls.filter((call) => call === name).length;
  const extra: string[] = [];
  for (const name of ["insert", "update", "delete", "execute", "transaction"]) {
    extra.push(...h.calls.filter((call) => call === name));
  }
  if (count("select") > 1) extra.push("select");
  if (count("findFirst") > 1) extra.push("findFirst");
  if (h.adminCreated.mock.calls.length > 0) extra.push("admin client");
  return extra;
}

// ---------------------------------------------------------------------------------------------
// A forged form: every field of every action, filled with plausible, valid values
// ---------------------------------------------------------------------------------------------

const UUID = "22222222-2222-4222-8222-222222222222";
const VERSION = "2026-11-25T18:44:00.123456Z";
const ECHO = "Vervalste-klant-ECHO";
const FORGED: Record<string, string> = {
  taskNumber: "1043",
  version: VERSION,
  task: `1043@${VERSION}`,
  view: "task",
  reason: "Vervalste reden",
  id: UUID,
  profileId: UUID,
  assigneeId: UUID,
  customerMode: "existing",
  customerId: UUID,
  newCustomerName: ECHO,
  newCustomerPhone: "0470 12 34 56",
  newCustomerEmail: "echo@example.com",
  newCustomerNotes: "notitie",
  name: ECHO,
  street: "Gasthuisstraat 23",
  postalCode: "2300",
  city: "Turnhout",
  phone: "014 41 22 87",
  email: "vervalst@example.com",
  notes: "notitie",
  locationStreet: "Gasthuisstraat 23",
  locationPostalCode: "2300",
  locationCity: "Turnhout",
  workType: "inspection",
  instructions: "Vervalste instructies",
  scheduledDate: "2031-05-05",
  startTime: "09:00",
  estimatedMinutes: "60",
  workedMinutes: "90",
  correctedMinutes: "120",
  fullName: ECHO,
  // B9: one row of the start times, changed from "not set".
  technicianId: UUID,
  [`start-${UUID}`]: "07:30",
  // B8: the start time of one day (`technicianId` and `startTime` are above).
  day: "2031-05-05",
  // B8: a move by dragging (the other fields are above).
  source: "calendar",
  // F1: a price or a material.
  description: ECHO,
  unit: "piece",
  price: "12,50",
  validFrom: "2031-05-05",
  articleCode: "A-1",
};

function forgedForm(): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(FORGED)) {
    data.set(key, value);
  }
  return data;
}

type Action = (...args: unknown[]) => Promise<unknown>;

async function load(key: string): Promise<Action> {
  const [file, name] = key.split("#");
  const loaded = (await import(/* @vite-ignore */ `./${file.slice("app/".length)}`)) as Record<
    string,
    Action
  >;
  return loaded[name];
}

function invoke(shape: string, action: Action): Promise<unknown> {
  switch (shape) {
    case "state-form":
      return action(null, forgedForm());
    case "form":
      return action(forgedForm());
    case "text":
      return action(ECHO);
    default:
      return action();
  }
}

async function outcomeOf(promise: Promise<unknown>): Promise<{ result?: unknown; error?: Error }> {
  try {
    return { result: await promise };
  } catch (error) {
    return { error: error as Error };
  }
}

// ---------------------------------------------------------------------------------------------
// The actions of a role-bound route group
// ---------------------------------------------------------------------------------------------

const roleBound = ACTIONS.filter(
  (entry) => entry.access === "backoffice" || entry.access === "technician",
);

describe.each(roleBound.map((entry) => [entry.key, entry] as const))("%s", (_key, entry) => {
  it.each(scenarios.map((scenario) => [scenario.name, scenario] as const))(
    "%s",
    async (_name, scenario) => {
      scenario.setup();
      const action = await load(entry.key);
      const { result, error } = await outcomeOf(invoke(entry.shape, action));

      if (scenario.role === entry.access) {
        // Allowed: the check is passed and the action goes on to the data (the fake database
        // refuses every write, so the action ends with its own technical message).
        expect(JSON.stringify(result ?? error?.message)).not.toMatch(
          /geen toegang|niet \(meer\) aangemeld|uitgeschakeld/,
        );
        expect(touched().length, "an allowed caller must reach the data").toBeGreaterThan(0);
        return;
      }

      const expected = scenario.role ? MESSAGES.forbidden : scenario.refusal!;
      expect(error, "a refusal is an answer, not an exception").toBeUndefined();
      const answer = JSON.stringify(result);
      expect(answer).toContain(expected);
      // Nothing was read or written, no admin client was made.
      expect(touched()).toEqual([]);
      // A signed-in user of the wrong role is offered to the audit log as `forbidden` (ADR-0007);
      // the writer itself keeps every other kind of refusal out (tested in `access-denied.test.ts`).
      expect(h.denied.filter((code) => code === "forbidden")).toEqual(
        scenario.role ? ["forbidden"] : [],
      );
      // Nothing about the caller or about the forged form comes back.
      expect(answer).not.toContain(PROFILE_NAME);
      expect(answer).not.toContain(PROFILE_EMAIL);
      expect(answer).not.toContain(ECHO);
      expect(answer).not.toContain(UUID);
    },
  );
});

// ---------------------------------------------------------------------------------------------
// The public and the restricted actions
// ---------------------------------------------------------------------------------------------

describe("setPassword: only a session that is waiting for a password may choose one", () => {
  it.each(scenarios.map((scenario) => [scenario.name, scenario] as const))(
    "%s",
    async (_name, scenario) => {
      scenario.setup();
      const { setPassword } = await import("./set-password/actions");
      const form = new FormData();
      form.set("password", "een-sterk-nieuw-wachtwoord");
      form.set("confirmPassword", "een-sterk-nieuw-wachtwoord");
      await outcomeOf(setPassword(null, form));

      if (scenario.mayChoosePassword) {
        expect(h.updateUser).toHaveBeenCalledTimes(1);
      } else {
        // Somebody who is fully signed in, or not at all, cannot set a password this way.
        expect(h.updateUser).not.toHaveBeenCalled();
        expect(touched()).toEqual([]);
      }
    },
  );

  it("tells a caller without such a session only that the link is not valid", async () => {
    scenarios[3].setup();
    const { setPassword } = await import("./set-password/actions");
    const form = new FormData();
    form.set("password", "een-sterk-nieuw-wachtwoord");
    form.set("confirmPassword", "een-sterk-nieuw-wachtwoord");
    const answer = JSON.stringify(await setPassword(null, form));
    expect(answer).toContain(MESSAGES.inviteLinkInvalid);
    expect(answer).not.toContain(PROFILE_EMAIL);
  });
});

describe("signOut and cancelPasswordReset work for everybody and always end on the login page", () => {
  it.each(scenarios.map((scenario) => [scenario.name, scenario] as const))(
    "%s",
    async (_n, scenario) => {
      scenario.setup();
      const { signOut } = await import("./auth/actions");
      const { cancelPasswordReset } = await import("./set-password/actions");
      expect((await outcomeOf(signOut())).error?.message).toBe("NEXT_REDIRECT:/login");
      h.calls.length = 0;
      expect((await outcomeOf(cancelPasswordReset())).error?.message).toBe("NEXT_REDIRECT:/login");
      // Only the row of a recovery session of this very caller may be removed.
      const removed = h.calls.includes("delete");
      expect(removed).toBe(scenario.name === "recovery session (wachtwoord vergeten)");
    },
  );
});

describe("login", () => {
  it("never writes a session or reads data for an empty or a wrong form, and says the same for every wrong combination", async () => {
    const { login } = await import("./login/actions");
    const empty = JSON.stringify(await login(null, new FormData()));
    expect(empty).toContain("Vul je e-mailadres in.");

    h.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: new AuthApiError("Invalid login credentials", 400, "invalid_credentials"),
    });
    const form = (email: string) => {
      const data = new FormData();
      data.set("email", email);
      data.set("password", "een-verkeerd-wachtwoord");
      return data;
    };
    const known = JSON.stringify(await login(null, form("bekend@example.com")));
    const unknown = JSON.stringify(await login(null, form("onbekend@example.com")));
    expect(known).toContain(MESSAGES.mismatch);
    expect(unknown.replace("onbekend", "bekend")).toBe(known);
    expect(h.setSession).not.toHaveBeenCalled();
    expect(h.calls).toEqual([]);
  });

  it("says the same for a known and an unknown address when the limit is reached, and never calls Supabase", async () => {
    const { login } = await import("./login/actions");
    h.loginAllowed = false;
    const form = (email: string) => {
      const data = new FormData();
      data.set("email", email);
      data.set("password", "het-juiste-wachtwoord");
      return data;
    };
    const known = JSON.stringify(await login(null, form("bekend@example.com")));
    const unknown = JSON.stringify(await login(null, form("onbekend@example.com")));
    expect(known).toContain("Te veel pogingen. Probeer het over enkele minuten opnieuw.");
    expect(unknown.replace("onbekend", "bekend")).toBe(known);
    expect(h.signInWithPassword).not.toHaveBeenCalled();
    expect(h.setSession).not.toHaveBeenCalled();
    expect(h.calls).toEqual([]);
  });

  it("gives a deactivated profile with the right password the same message as a wrong password", async () => {
    const { login } = await import("./login/actions");
    h.signInWithPassword.mockResolvedValue({
      data: {
        user: { id: baseProfile.id },
        session: { access_token: "a", refresh_token: "r" },
      },
      error: null,
    });
    h.profile = { ...baseProfile, isActive: false, deactivatedAt: new Date() };
    const data = new FormData();
    data.set("email", "bram@example.com");
    data.set("password", "het-juiste-wachtwoord");
    const answer = JSON.stringify(await login(null, data));
    expect(answer).toContain(MESSAGES.mismatch);
    expect(answer).not.toContain("uitgeschakeld");
    expect(h.setSession).not.toHaveBeenCalled();
    // The session that was just made is ended again.
    expect(h.signOut).toHaveBeenCalled();
  });

  it("gives an invited user who has no password yet the same message", async () => {
    const { login } = await import("./login/actions");
    h.signInWithPassword.mockResolvedValue({
      data: { user: { id: baseProfile.id }, session: { access_token: "a", refresh_token: "r" } },
      error: null,
    });
    h.profile = { ...baseProfile, invitePending: true };
    const data = new FormData();
    data.set("email", "yana@example.com");
    data.set("password", "het-juiste-wachtwoord");
    expect(JSON.stringify(await login(null, data))).toContain(MESSAGES.mismatch);
    expect(h.setSession).not.toHaveBeenCalled();
  });
});

describe("requestPasswordReset gives the same answer for every address", () => {
  it("answers { sent: true } for an active, a deactivated and an unknown profile, and only mails the active one", async () => {
    const { requestPasswordReset } = await import("./forgot-password/actions");
    h.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    const cases: [Record<string, unknown> | undefined, number][] = [
      [{ ...baseProfile }, 1],
      [{ ...baseProfile, isActive: false, deactivatedAt: new Date() }, 0],
      [undefined, 0],
    ];
    const answers: string[] = [];
    for (const [profile, mails] of cases) {
      h.profile = profile;
      h.resetPasswordForEmail.mockClear();
      const data = new FormData();
      data.set("email", "iemand@example.com");
      answers.push(JSON.stringify(await requestPasswordReset(null, data)));
      for (const task of h.afterTasks.splice(0)) {
        await task();
      }
      expect(h.resetPasswordForEmail).toHaveBeenCalledTimes(mails);
    }
    expect(new Set(answers)).toEqual(new Set(['{"sent":true}']));
  });

  it("answers the same, and asks for no mail, when the limit per address or IP address is reached", async () => {
    const { requestPasswordReset } = await import("./forgot-password/actions");
    h.profile = { ...baseProfile };
    h.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    const answers: string[] = [];
    for (const allowed of [true, false]) {
      h.resetAllowed = allowed;
      h.resetPasswordForEmail.mockClear();
      const data = new FormData();
      data.set("email", "iemand@example.com");
      answers.push(JSON.stringify(await requestPasswordReset(null, data)));
      for (const task of h.afterTasks.splice(0)) {
        await task();
      }
      expect(h.resetPasswordForEmail).toHaveBeenCalledTimes(allowed ? 1 : 0);
    }
    expect(new Set(answers)).toEqual(new Set(['{"sent":true}']));
  });

  it("answers the same when Supabase refuses to send (rate limit)", async () => {
    const { requestPasswordReset } = await import("./forgot-password/actions");
    h.profile = { ...baseProfile };
    h.resetPasswordForEmail.mockResolvedValue({
      data: {},
      error: new AuthApiError("rate limit", 429, "over_email_send_rate_limit"),
    });
    const data = new FormData();
    data.set("email", "iemand@example.com");
    expect(JSON.stringify(await requestPasswordReset(null, data))).toBe('{"sent":true}');
    for (const task of h.afterTasks.splice(0)) {
      await task();
    }
  });
});

describe("confirmLink", () => {
  it.each(scenarios.map((scenario) => [scenario.name, scenario] as const))(
    "a token that Auth does not accept leads to the general message, whoever calls (%s)",
    async (_name, scenario) => {
      scenario.setup();
      h.verifyOtp.mockResolvedValue({
        data: { user: null, session: null },
        error: new AuthApiError("expired", 403, "otp_expired"),
      });
      const { confirmLink } = await import("./auth/confirm/actions");
      const data = new FormData();
      data.set("token_hash", "geen-geldig-token");
      data.set("type", "invite");
      expect((await outcomeOf(confirmLink(data))).error?.message).toBe(
        "NEXT_REDIRECT:/set-password?mode=invite&error=link",
      );
      expect(touched()).toEqual([]);
    },
  );
});
