import { AuthApiError } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

const requireRole = vi.fn();
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  // Keep the real AuthError class: the actions recognize it with `instanceof`.
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  requireRole: (...args: unknown[]) => requireRole(...args),
}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

// Database: `select().from().where().limit()` finds an existing profile, `insert().values()
// .onConflictDoNothing().returning()` adds one, `query.profiles.findFirst` reads one.
const existingProfiles = vi.fn();
const returning = vi.fn();
const values = vi.fn();
const findFirst = vi.fn();
// `execute` reads `auth.users` (the account with this address, if any).
const execute = vi.fn();
// `transaction` hands a stand-in transaction to the callback; the rule itself is tested in
// `deactivate.db.test.ts` against a real database.
const transaction = vi.fn();
const tx = { marker: "tx" };
const revokeInvitationProfile = vi.fn();
vi.mock("@/lib/technicians/revoke", () => ({
  revokeInvitationProfile: (...args: unknown[]) => revokeInvitationProfile(...args),
}));
const deactivateTechnicianProfile = vi.fn();
vi.mock("@/lib/technicians/deactivate", () => ({
  deactivateTechnicianProfile: (...args: unknown[]) => deactivateTechnicianProfile(...args),
}));
const reactivateTechnicianProfile = vi.fn();
vi.mock("@/lib/technicians/reactivate", () => ({
  reactivateTechnicianProfile: (...args: unknown[]) => reactivateTechnicianProfile(...args),
}));
vi.mock("@/db/client", () => ({
  getDb: () => ({
    transaction: (callback: (tx: unknown) => Promise<unknown>) => transaction(callback),
    execute: (...args: unknown[]) => execute(...args),
    select: () => ({ from: () => ({ where: () => ({ limit: existingProfiles }) }) }),
    insert: () => ({
      values: (...args: unknown[]) => {
        values(...args);
        return { onConflictDoNothing: () => ({ returning }) };
      },
    }),
    query: { profiles: { findFirst } },
  }),
}));

const inviteUserByEmail = vi.fn();
const deleteUser = vi.fn();
const updateUserById = vi.fn();
// The options of the admin client behind every change of a block, and behind every deletion
// (also the clean-up inside the invite flow).
type AdminOptions = { requestTimeoutMs?: number } | undefined;
const optionsOfChangingCalls: AdminOptions[] = [];
const optionsOfDeletes: AdminOptions[] = [];
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: (options?: AdminOptions) => ({
    auth: {
      admin: {
        inviteUserByEmail,
        deleteUser: (...args: unknown[]) => {
          optionsOfDeletes.push(options);
          return deleteUser(...args);
        },
        updateUserById: (...args: unknown[]) => {
          const payload = args[1] as { ban_duration?: string } | undefined;
          if (payload?.ban_duration !== undefined) {
            optionsOfChangingCalls.push(options);
          }
          return updateUserById(...args);
        },
      },
    },
  }),
}));
const resetPasswordForEmail = vi.fn();
vi.mock("@/lib/supabase/credentials", () => ({
  createSupabaseCredentialsClient: () => ({ auth: { resetPasswordForEmail } }),
}));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
}));

// The counter has its own database tests; here only what the action asks of it matters.
const clearFailedLoginsOfAccount = vi.fn();
vi.mock("@/lib/auth/attempt-limiter", () => ({
  clearFailedLoginsOfAccount: (...args: unknown[]) => clearFailedLoginsOfAccount(...args),
}));
// `auth.users` is read by `readAuthEmails`; `accountEmails` (pure) stays real.
const readAuthEmails = vi.fn();
vi.mock("@/lib/technicians/login-blocks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/technicians/login-blocks")>()),
  readAuthEmails: (...args: unknown[]) => readAuthEmails(...args),
}));

import { AuthError } from "@/lib/auth/session";
import { AUTH_BAN_CLIENT_OPTIONS, AUTH_BAN_TIMEOUT_MS } from "@/lib/technicians/ban";

import {
  deactivateTechnician,
  inviteTechnician,
  reactivateTechnician,
  resendInvite,
  revokeInvitation,
  unblockLogin,
} from "./actions";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    data.set(key, value);
  }
  return data;
}

const sofie = {
  id: "s1",
  email: "sofie@frisair.be",
  fullName: "Sofie Peeters",
  role: "backoffice",
};
const valid = { fullName: "Kevin Wouters", email: "Kevin.Wouters@FrisAir.be" };
const authUserId = "11111111-1111-4111-8111-111111111111";

let consoleError: ReturnType<typeof vi.spyOn>;

// Issue #61: a slow Auth request must really be cancelled. A block, unblock or delete that goes
// through an admin client without the request time-out would only be abandoned by the race.
afterEach(() => {
  for (const options of [...optionsOfChangingCalls, ...optionsOfDeletes]) {
    expect(options).toEqual(AUTH_BAN_CLIENT_OPTIONS);
  }
});

beforeEach(() => {
  vi.resetAllMocks();
  optionsOfChangingCalls.length = 0;
  optionsOfDeletes.length = 0;
  vi.stubEnv("SITE_URL", "http://localhost:3000");
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  requireRole.mockResolvedValue(sofie);
  existingProfiles.mockResolvedValue([]);
  clearFailedLoginsOfAccount.mockResolvedValue(undefined);
  readAuthEmails.mockResolvedValue(new Map());
  inviteUserByEmail.mockResolvedValue({ data: { user: { id: authUserId } }, error: null });
  deleteUser.mockResolvedValue({ error: null });
  updateUserById.mockResolvedValue({ error: null });
  resetPasswordForEmail.mockResolvedValue({ error: null });
  // No Auth account with this address yet.
  execute.mockResolvedValue([]);
  returning.mockResolvedValue([{ id: authUserId }]);
  // Like Drizzle: run the callback, roll back (here: reject) when it throws.
  transaction.mockImplementation((callback: (tx: unknown) => Promise<unknown>) => callback(tx));
});

describe("inviteTechnician: who may do it", () => {
  it("requires the backoffice role and does nothing else for a technician", async () => {
    requireRole.mockRejectedValue(new AuthError("forbidden"));
    const state = await inviteTechnician(null, form(valid));
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(state).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Je hebt geen toegang om dit te doen.",
    });
    expect(existingProfiles).not.toHaveBeenCalled();
    expect(inviteUserByEmail).not.toHaveBeenCalled();
    expect(values).not.toHaveBeenCalled();
  });

  it.each([
    ["unauthenticated", "Je bent niet (meer) aangemeld. Meld je opnieuw aan."],
    ["password-pending", "Je bent niet (meer) aangemeld. Meld je opnieuw aan."],
    ["inactive", "Je account is uitgeschakeld. Neem contact op met kantoor."],
  ] as const)("refuses a caller who is %s", async (code, formError) => {
    requireRole.mockRejectedValue(new AuthError(code));
    expect(await inviteTechnician(null, form(valid))).toMatchObject({ ok: false, formError });
    expect(inviteUserByEmail).not.toHaveBeenCalled();
  });

  it("does not hide unexpected errors of the role check", async () => {
    requireRole.mockRejectedValue(new Error("boom"));
    await expect(inviteTechnician(null, form(valid))).rejects.toThrow("boom");
  });
});

describe("inviteTechnician: validation", () => {
  it("reports both fields of an empty form without calling Auth or the database", async () => {
    const state = await inviteTechnician(null, form({ fullName: "", email: "" }));
    expect(state).toEqual({
      ok: false,
      fieldErrors: { fullName: "Vul de naam in.", email: "Vul een geldig e-mailadres in." },
      values: { fullName: "", email: "" },
    });
    expect(existingProfiles).not.toHaveBeenCalled();
    expect(inviteUserByEmail).not.toHaveBeenCalled();
  });

  it("keeps what was typed so the dialog can show it again", async () => {
    const state = await inviteTechnician(null, form({ fullName: "Kevin", email: "geen-adres" }));
    expect(state).toEqual({
      ok: false,
      fieldErrors: { email: "Vul een geldig e-mailadres in." },
      values: { fullName: "Kevin", email: "geen-adres" },
    });
  });

  it("treats missing form fields like empty ones", async () => {
    const state = await inviteTechnician(null, new FormData());
    expect(state).toMatchObject({ ok: false, fieldErrors: { fullName: "Vul de naam in." } });
  });
});

describe("inviteTechnician: success", () => {
  it("invites by e-mail, then saves a technician profile that waits for its password", async () => {
    const state = await inviteTechnician(null, form(valid));

    expect(state).toEqual({
      ok: true,
      message:
        "Uitnodiging verstuurd naar kevin.wouters@frisair.be. De technieker krijgt een mail met een link om een wachtwoord te kiezen.",
    });
    // Normalized address, and the redirect URL comes from SITE_URL.
    expect(inviteUserByEmail).toHaveBeenCalledWith("kevin.wouters@frisair.be", {
      redirectTo: "http://localhost:3000/auth/confirm",
    });
    expect(values).toHaveBeenCalledWith({
      id: authUserId,
      fullName: "Kevin Wouters",
      email: "kevin.wouters@frisair.be",
      role: "technician",
      invitePending: true,
    });
    // The new Auth user is marked as created by this application (only the admin API can do that).
    expect(updateUserById).toHaveBeenCalledWith(authUserId, {
      app_metadata: { invited_by_app: true },
    });
    expect(updateUserById.mock.invocationCallOrder[0]).toBeLessThan(
      values.mock.invocationCallOrder[0],
    );
    expect(deleteUser).not.toHaveBeenCalled();
    expect(revalidatePath).toHaveBeenCalledWith("/technicians");
  });

  it("never takes the redirect URL from the request: a different SITE_URL changes the link", async () => {
    vi.stubEnv("SITE_URL", "https://planning.frisair.be/");
    await inviteTechnician(null, form(valid));
    expect(inviteUserByEmail).toHaveBeenCalledWith(expect.any(String), {
      redirectTo: "https://planning.frisair.be/auth/confirm",
    });
  });

  it("does not put an address in the logs", async () => {
    await inviteTechnician(null, form(valid));
    expect(consoleError).not.toHaveBeenCalled();
  });
});

describe("inviteTechnician: duplicate e-mail address", () => {
  const duplicate = {
    ok: false,
    fieldErrors: { email: "Er bestaat al een gebruiker met dit e-mailadres." },
    values: { fullName: "Kevin Wouters", email: "kevin.wouters@frisair.be" },
  };

  it("refuses an address that already has a profile, whatever its role, and sends nothing", async () => {
    existingProfiles.mockResolvedValue([{ id: "x" }]);
    expect(await inviteTechnician(null, form(valid))).toEqual(duplicate);
    expect(inviteUserByEmail).not.toHaveBeenCalled();
    expect(values).not.toHaveBeenCalled();
  });

  it("refuses the address of a backoffice user in the same way (no technician with that address)", async () => {
    existingProfiles.mockResolvedValue([{ id: sofie.id }]);
    const state = await inviteTechnician(null, form({ fullName: "Sofie", email: sofie.email }));
    expect(state).toMatchObject({
      ok: false,
      fieldErrors: { email: "Er bestaat al een gebruiker met dit e-mailadres." },
    });
    expect(inviteUserByEmail).not.toHaveBeenCalled();
    expect(values).not.toHaveBeenCalled();
  });

  it.each(["email_exists", "user_already_exists"])(
    "refuses an address that Auth already knows (%s), without creating a profile for it",
    async (code) => {
      inviteUserByEmail.mockResolvedValue({
        data: { user: null },
        error: new AuthApiError("already registered", 422, code),
      });
      expect(await inviteTechnician(null, form(valid))).toEqual(duplicate);
      expect(values).not.toHaveBeenCalled();
      expect(deleteUser).not.toHaveBeenCalled();
    },
  );

  it("treats a lost race (the profile appeared in the meantime) as a duplicate and removes nothing", async () => {
    returning.mockResolvedValue([]);
    expect(await inviteTechnician(null, form(valid))).toEqual(duplicate);
    expect(deleteUser).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("inviteTechnician: an Auth account without a profile", () => {
  it("refuses an account that this application did not create, without a mail, a role or a removal", async () => {
    // For example somebody who registered by themselves while sign-up was still open.
    execute.mockResolvedValue([{ id: authUserId, invited_by_app: null }]);
    expect(await inviteTechnician(null, form(valid))).toMatchObject({
      ok: false,
      fieldErrors: { email: "Er bestaat al een gebruiker met dit e-mailadres." },
    });
    expect(inviteUserByEmail).not.toHaveBeenCalled();
    expect(updateUserById).not.toHaveBeenCalled();
    expect(values).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("reuses an account that this application created earlier (interrupted invitation) and heals it", async () => {
    execute.mockResolvedValue([{ id: authUserId, invited_by_app: "true" }]);
    expect(await inviteTechnician(null, form(valid))).toMatchObject({ ok: true });
    expect(inviteUserByEmail).toHaveBeenCalled();
    // Already marked: nothing to set again; only a block left by a revoked invitation is lifted.
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith(authUserId, { ban_duration: "none" });
    expect(values).toHaveBeenCalledWith(expect.objectContaining({ id: authUserId }));
  });

  it("refuses as a duplicate when the account has a profile under another address, and keeps its block", async () => {
    // The e-mail address of the Auth account was changed by the user: no profile with this
    // address, but the account itself belongs to a (maybe switched-off) technician.
    execute.mockResolvedValue([{ id: authUserId, invited_by_app: "true" }]);
    existingProfiles.mockResolvedValueOnce([]).mockResolvedValueOnce([{ id: authUserId }]);
    expect(await inviteTechnician(null, form(valid))).toMatchObject({
      ok: false,
      fieldErrors: { email: "Er bestaat al een gebruiker met dit e-mailadres." },
    });
    expect(updateUserById).not.toHaveBeenCalled();
    expect(inviteUserByEmail).not.toHaveBeenCalled();
    expect(values).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("adds nothing when Auth answers with another account than the one that was found", async () => {
    execute.mockResolvedValue([
      { id: "99999999-9999-4999-8999-999999999999", invited_by_app: "true" },
    ]);
    expect(await inviteTechnician(null, form(valid))).toMatchObject({ ok: false });
    expect(values).not.toHaveBeenCalled();
    // The account that Auth created instead is marked, so it does not block the address (#66).
    expect(updateUserById).toHaveBeenCalledWith(authUserId, {
      app_metadata: { invited_by_app: true },
    });
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("removes that other account when it cannot be marked either", async () => {
    execute.mockResolvedValue([
      { id: "99999999-9999-4999-8999-999999999999", invited_by_app: "true" },
    ]);
    // The first call lifts the block of the account that was found; the second marks the new one.
    updateUserById.mockResolvedValueOnce({ error: null });
    updateUserById.mockResolvedValue({
      error: new AuthApiError("boom", 500, "unexpected_failure"),
    });
    expect(await inviteTechnician(null, form(valid))).toMatchObject({ ok: false });
    expect(deleteUser).toHaveBeenCalledWith(authUserId);
  });

  it("removes the new Auth user again when it cannot be marked", async () => {
    updateUserById.mockResolvedValue({
      error: new AuthApiError("boom", 500, "unexpected_failure"),
    });
    expect(await inviteTechnician(null, form(valid))).toMatchObject({
      ok: false,
      formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
    expect(deleteUser).toHaveBeenCalledWith(authUserId);
    expect(values).not.toHaveBeenCalled();
  });
});

describe("inviteTechnician: when something fails", () => {
  const technical = "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.";

  it("removes the Auth user again when the profile cannot be saved, so nothing is left half done", async () => {
    returning.mockRejectedValue(
      Object.assign(new Error("db down for kevin@x.be"), { code: "08006" }),
    );
    const state = await inviteTechnician(null, form(valid));
    expect(state).toMatchObject({ ok: false, formError: technical });
    expect(deleteUser).toHaveBeenCalledWith(authUserId);
    expect(revalidatePath).not.toHaveBeenCalled();
    // The log holds the kind of error, never its message (which could hold the address).
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("kevin");
  });

  it("still reports the problem when the clean-up fails as well", async () => {
    returning.mockRejectedValue(new Error("db down"));
    deleteUser.mockResolvedValue({ error: new AuthApiError("nope", 500, "unexpected_failure") });
    expect(await inviteTechnician(null, form(valid))).toMatchObject({
      ok: false,
      formError: technical,
    });
  });

  it("says so when too many mails were sent", async () => {
    inviteUserByEmail.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("rate limit", 429, "over_email_send_rate_limit"),
    });
    expect(await inviteTechnician(null, form(valid))).toMatchObject({
      ok: false,
      formError: "Er zijn te veel mails verstuurd. Probeer het over enkele minuten opnieuw.",
    });
    expect(values).not.toHaveBeenCalled();
  });

  it("puts an address that Auth refuses as invalid under the e-mail field", async () => {
    inviteUserByEmail.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("invalid", 400, "email_address_invalid"),
    });
    expect(await inviteTechnician(null, form(valid))).toMatchObject({
      ok: false,
      fieldErrors: { email: "Vul een geldig e-mailadres in." },
    });
  });

  it("gives the technical message for any other Auth error and creates no profile", async () => {
    inviteUserByEmail.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("boom", 500, "unexpected_failure"),
    });
    expect(await inviteTechnician(null, form(valid))).toMatchObject({
      ok: false,
      formError: technical,
    });
    expect(values).not.toHaveBeenCalled();
  });

  it("gives the technical message, and sends nothing, when SITE_URL is not set", async () => {
    vi.stubEnv("SITE_URL", "");
    expect(await inviteTechnician(null, form(valid))).toMatchObject({
      ok: false,
      formError: technical,
    });
    expect(inviteUserByEmail).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledWith(
      "Inviting a technician failed unexpectedly:",
      expect.stringContaining("SITE_URL is not set"),
    );
  });
});

describe("resendInvite", () => {
  const pending = {
    id: authUserId,
    email: "yana@frisair.be",
    fullName: "Yana Willems",
    role: "technician",
    isActive: true,
    invitePending: true,
  };

  beforeEach(() => {
    findFirst.mockResolvedValue(pending);
  });

  it("requires the backoffice role", async () => {
    requireRole.mockRejectedValue(new AuthError("forbidden"));
    expect(await resendInvite(null, form({ id: authUserId }))).toMatchObject({
      ok: false,
      formError: "Je hebt geen toegang om dit te doen.",
    });
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(findFirst).not.toHaveBeenCalled();
    expect(inviteUserByEmail).not.toHaveBeenCalled();
  });

  it("sends the invitation again to the address in the database, not to one from the form", async () => {
    const state = await resendInvite(null, form({ id: authUserId, email: "boef@evil.example" }));
    expect(state).toEqual({
      ok: true,
      message: "Uitnodiging opnieuw verstuurd naar yana@frisair.be.",
    });
    expect(inviteUserByEmail).toHaveBeenCalledWith("yana@frisair.be", {
      redirectTo: "http://localhost:3000/auth/confirm",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/technicians");
  });

  it("marks the new account and says the technician is gone when the account was deleted in between (#66)", async () => {
    const newId = "99999999-9999-4999-8999-999999999999";
    inviteUserByEmail.mockResolvedValue({ data: { user: { id: newId } }, error: null });
    expect(await resendInvite(null, form({ id: authUserId }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Deze technieker bestaat niet (meer). Laad de pagina opnieuw.",
    });
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith(newId, {
      app_metadata: { invited_by_app: true },
    });
    expect(deleteUser).not.toHaveBeenCalled();
    // The race path leaves a trace: the id of the technician, never the address (issue #172).
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(consoleError.mock.calls)).toContain(authUserId);
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("yana@frisair.be");
  });

  it("removes that new account when it cannot be marked", async () => {
    const newId = "99999999-9999-4999-8999-999999999999";
    inviteUserByEmail.mockResolvedValue({ data: { user: { id: newId } }, error: null });
    updateUserById.mockResolvedValue({
      error: new AuthApiError("boom", 500, "unexpected_failure"),
    });
    expect(await resendInvite(null, form({ id: authUserId }))).toMatchObject({ ok: false });
    expect(deleteUser).toHaveBeenCalledWith(newId);
  });

  it("leaves the account alone when Auth answers with the same account", async () => {
    inviteUserByEmail.mockResolvedValue({ data: { user: { id: authUserId } }, error: null });
    expect(await resendInvite(null, form({ id: authUserId }))).toMatchObject({ ok: true });
    expect(updateUserById).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it.each(["", "niet-een-uuid", "1 or 1=1"])(
    "refuses the id %j without touching anything",
    async (id) => {
      expect(await resendInvite(null, form({ id }))).toMatchObject({
        ok: false,
        formError: "Deze technieker bestaat niet (meer). Laad de pagina opnieuw.",
      });
      expect(findFirst).not.toHaveBeenCalled();
      expect(inviteUserByEmail).not.toHaveBeenCalled();
    },
  );

  it("refuses an unknown id, and the id of a backoffice user", async () => {
    findFirst.mockResolvedValue(undefined);
    expect(await resendInvite(null, form({ id: authUserId }))).toMatchObject({ ok: false });
    findFirst.mockResolvedValue({ ...pending, role: "backoffice" });
    expect(await resendInvite(null, form({ id: authUserId }))).toMatchObject({
      ok: false,
      formError: "Deze technieker bestaat niet (meer). Laad de pagina opnieuw.",
    });
    expect(inviteUserByEmail).not.toHaveBeenCalled();
  });

  it("refuses a technician who already chose a password", async () => {
    findFirst.mockResolvedValue({ ...pending, invitePending: false });
    expect(await resendInvite(null, form({ id: authUserId }))).toMatchObject({
      ok: false,
      formError: "Yana Willems heeft al een wachtwoord gekozen. Laad de pagina opnieuw.",
    });
    expect(inviteUserByEmail).not.toHaveBeenCalled();
  });

  it("refuses a technician who is switched off", async () => {
    findFirst.mockResolvedValue({ ...pending, isActive: false });
    expect(await resendInvite(null, form({ id: authUserId }))).toMatchObject({
      ok: false,
      formError: "Yana Willems is uitgeschakeld. Een uitnodiging versturen kan niet.",
    });
    expect(inviteUserByEmail).not.toHaveBeenCalled();
  });

  it("sends a recovery link when the first link was already opened (the address is confirmed)", async () => {
    inviteUserByEmail.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("already registered", 422, "email_exists"),
    });
    const state = await resendInvite(null, form({ id: authUserId }));
    expect(state).toEqual({
      ok: true,
      message: "Uitnodiging opnieuw verstuurd naar yana@frisair.be.",
    });
    expect(resetPasswordForEmail).toHaveBeenCalledWith("yana@frisair.be", {
      redirectTo: "http://localhost:3000/auth/confirm",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/technicians");
  });

  it("does not use the recovery mail when the invitation could be sent", async () => {
    await resendInvite(null, form({ id: authUserId }));
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("reports problems of the recovery mail too, and never mentions a password reminder", async () => {
    inviteUserByEmail.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("already registered", 422, "email_exists"),
    });
    resetPasswordForEmail.mockResolvedValue({
      error: new AuthApiError("slow down", 429, "over_email_send_rate_limit"),
    });
    expect(await resendInvite(null, form({ id: authUserId }))).toMatchObject({
      ok: false,
      formError: "Er zijn te veel mails verstuurd. Probeer het over enkele minuten opnieuw.",
    });
    resetPasswordForEmail.mockResolvedValue({
      error: new AuthApiError("boom", 500, "unexpected_failure"),
    });
    const state = await resendInvite(null, form({ id: authUserId }));
    expect(state).toMatchObject({ ok: false });
    expect(JSON.stringify(state)).not.toMatch(/vergeten/i);
  });

  it("says so when too many mails were sent, and gives the technical message otherwise", async () => {
    inviteUserByEmail.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("rate limit", 429, "over_email_send_rate_limit"),
    });
    expect(await resendInvite(null, form({ id: authUserId }))).toMatchObject({
      formError: "Er zijn te veel mails verstuurd. Probeer het over enkele minuten opnieuw.",
    });
    inviteUserByEmail.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("boom", 500, "unexpected_failure"),
    });
    expect(await resendInvite(null, form({ id: authUserId }))).toMatchObject({
      formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
  });

  it("gives the technical message when the database fails", async () => {
    findFirst.mockRejectedValue(new Error("db down"));
    expect(await resendInvite(null, form({ id: authUserId }))).toMatchObject({
      ok: false,
      formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
  });
});

describe("deactivateTechnician", () => {
  const id = authUserId;

  it("requires the backoffice role and touches nothing for anyone else", async () => {
    requireRole.mockRejectedValue(new AuthError("forbidden"));
    expect(await deactivateTechnician(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Je hebt geen toegang om dit te doen.",
    });
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(transaction).not.toHaveBeenCalled();
    expect(updateUserById).not.toHaveBeenCalled();
  });

  it.each([
    ["unauthenticated", "Je bent niet (meer) aangemeld. Meld je opnieuw aan."],
    ["inactive", "Je account is uitgeschakeld. Neem contact op met kantoor."],
    ["reset-pending", "Je bent niet (meer) aangemeld. Meld je opnieuw aan."],
  ] as const)("refuses a caller who is %s", async (code, formError) => {
    requireRole.mockRejectedValue(new AuthError(code));
    expect(await deactivateTechnician(null, form({ id }))).toMatchObject({ ok: false, formError });
    expect(transaction).not.toHaveBeenCalled();
  });

  it("does not hide unexpected errors of the role check", async () => {
    requireRole.mockRejectedValue(new Error("boom"));
    await expect(deactivateTechnician(null, form({ id }))).rejects.toThrow("boom");
  });

  it.each(["", "not-a-uuid", "x"])("refuses the id %j without a database call", async (bad) => {
    expect(await deactivateTechnician(null, form({ id: bad }))).toMatchObject({
      ok: false,
      formError: "Deze technieker bestaat niet (meer). Laad de pagina opnieuw.",
    });
    expect(await deactivateTechnician(null, new FormData())).toMatchObject({ ok: false });
    expect(transaction).not.toHaveBeenCalled();
  });

  it("switches the technician off, blocks the Auth account in the same transaction and refreshes the list", async () => {
    deactivateTechnicianProfile.mockResolvedValue({ kind: "deactivated", fullName: "Bram Claes" });
    // The block is set while the transaction callback still runs, so a failure can roll back.
    let blockedInsideTransaction = false;
    updateUserById.mockImplementation(async () => {
      blockedInsideTransaction = transaction.mock.calls.length === 1;
      return { error: null };
    });

    expect(await deactivateTechnician(null, form({ id }))).toEqual({
      ok: true,
      message: "Bram Claes is uitgeschakeld. Zijn afgewerkte taken en uren blijven bewaard.",
    });
    expect(deactivateTechnicianProfile).toHaveBeenCalledWith(tx, id);
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith(id, { ban_duration: "87600h" });
    expect(blockedInsideTransaction).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/technicians");
  });

  it("takes the id from the form only and ignores any other field", async () => {
    deactivateTechnicianProfile.mockResolvedValue({ kind: "deactivated", fullName: "Bram Claes" });
    await deactivateTechnician(null, form({ id, email: "evil@example.com", fullName: "Evil" }));
    expect(deactivateTechnicianProfile).toHaveBeenCalledWith(tx, id);
    expect(updateUserById).toHaveBeenCalledWith(id, { ban_duration: "87600h" });
  });

  it("refuses with the number of open tasks and does not block the Auth account", async () => {
    deactivateTechnicianProfile.mockResolvedValue({
      kind: "open-tasks",
      fullName: "Kevin Wouters",
      openTasks: 6,
    });
    expect(await deactivateTechnician(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError:
        "Uitschakelen kan nog niet. Kevin Wouters heeft nog taken die niet afgewerkt zijn (6). Wijs die eerst aan een andere technieker toe.",
      openTasks: 6,
    });
    expect(updateUserById).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    [{ kind: "not-found" }, "Deze technieker bestaat niet (meer). Laad de pagina opnieuw."],
    [
      { kind: "invited", fullName: "Yana Willems" },
      "Yana Willems heeft de uitnodiging nog niet aanvaard en kan daarom niet uitgeschakeld worden.",
    ],
  ])("refuses %j and changes nothing", async (outcome, formError) => {
    deactivateTechnicianProfile.mockResolvedValue(outcome);
    expect(await deactivateTechnician(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError,
    });
    expect(updateUserById).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rolls back and reports a technical problem when the Auth block fails", async () => {
    deactivateTechnicianProfile.mockResolvedValue({ kind: "deactivated", fullName: "Bram Claes" });
    updateUserById.mockResolvedValue({
      error: new AuthApiError("boom", 500, "unexpected_failure"),
    });
    // The transaction callback throws, so (as in Drizzle) the transaction rejects: no commit.
    expect(await deactivateTechnician(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
    expect(updateUserById).toHaveBeenCalledTimes(1); // No unblock: nothing was blocked.
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("lifts the block again when the commit fails after the account was blocked", async () => {
    deactivateTechnicianProfile.mockResolvedValue({ kind: "deactivated", fullName: "Bram Claes" });
    transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      await callback(tx);
      throw new Error("commit failed");
    });
    expect(await deactivateTechnician(null, form({ id }))).toMatchObject({ ok: false });
    expect(updateUserById).toHaveBeenNthCalledWith(1, id, { ban_duration: "87600h" });
    expect(updateUserById).toHaveBeenNthCalledWith(2, id, { ban_duration: "none" });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("gives the technical message when the database fails, without personal data in the log", async () => {
    transaction.mockRejectedValue(new Error("db down for kevin@frisair.be"));
    expect(await deactivateTechnician(null, form({ id }))).toMatchObject({
      ok: false,
      formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
    });
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("kevin@frisair.be");
  });

  it("logs the technician id (no name or e-mail) when the block cannot be lifted again", async () => {
    deactivateTechnicianProfile.mockResolvedValue({ kind: "deactivated", fullName: "Bram Claes" });
    transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      await callback(tx);
      throw new Error("commit failed");
    });
    updateUserById
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: new AuthApiError("boom", 500, "unexpected_failure") });
    expect(await deactivateTechnician(null, form({ id }))).toMatchObject({ ok: false });
    const logged = JSON.stringify(consoleError.mock.calls);
    expect(logged).toContain(id);
    expect(logged).not.toContain("Bram");
  });

  it("sets the block again when the technician turns out to be switched off already (ambiguous commit)", async () => {
    deactivateTechnicianProfile.mockResolvedValue({
      kind: "already-disabled",
      fullName: "Bram Claes",
    });
    expect(await deactivateTechnician(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Bram Claes is al uitgeschakeld. Laad de pagina opnieuw.",
    });
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith(id, { ban_duration: "87600h" });
  });

  it("repairs the block inside the transaction, while the row lock is still held", async () => {
    deactivateTechnicianProfile.mockResolvedValue({
      kind: "already-disabled",
      fullName: "Bram Claes",
    });
    let transactionOpen = false;
    let repairedInside = false;
    transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      transactionOpen = true;
      try {
        return await callback(tx);
      } finally {
        transactionOpen = false;
      }
    });
    updateUserById.mockImplementation(async () => {
      repairedInside = transactionOpen;
      return { error: null };
    });
    await deactivateTechnician(null, form({ id }));
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith(id, { ban_duration: "87600h" });
    expect(repairedInside).toBe(true);
  });

  it("only logs when repairing the block fails: no rollback, no extra attempts", async () => {
    deactivateTechnicianProfile.mockResolvedValue({
      kind: "already-disabled",
      fullName: "Bram Claes",
    });
    updateUserById.mockResolvedValue({
      error: new AuthApiError("boom", 500, "unexpected_failure"),
    });
    await deactivateTechnician(null, form({ id }));
    expect(updateUserById).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(consoleError.mock.calls)).toContain(id);
  });

  it("gives the same message and logs the id when repairing the block fails", async () => {
    deactivateTechnicianProfile.mockResolvedValue({
      kind: "already-disabled",
      fullName: "Bram Claes",
    });
    updateUserById.mockResolvedValue({
      error: new AuthApiError("boom", 500, "unexpected_failure"),
    });
    expect(await deactivateTechnician(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Bram Claes is al uitgeschakeld. Laad de pagina opnieuw.",
    });
    expect(JSON.stringify(consoleError.mock.calls)).toContain(id);
  });

  it("changes the block through a client that cancels slow requests (issue #61)", async () => {
    deactivateTechnicianProfile.mockResolvedValue({ kind: "deactivated", fullName: "Bram Claes" });
    await deactivateTechnician(null, form({ id }));
    expect(updateUserById).toHaveBeenCalledTimes(1);
    expect(optionsOfChangingCalls).toEqual([AUTH_BAN_CLIENT_OPTIONS]);
  });

  it("rolls back and undoes a possibly applied block when Auth does not answer in time", async () => {
    deactivateTechnicianProfile.mockResolvedValue({ kind: "deactivated", fullName: "Bram Claes" });
    vi.useFakeTimers();
    try {
      updateUserById.mockReturnValueOnce(new Promise(() => {}));
      updateUserById.mockResolvedValueOnce({ error: null });
      const result = deactivateTechnician(null, form({ id }));
      await vi.advanceTimersByTimeAsync(AUTH_BAN_TIMEOUT_MS);
      expect(await result).toMatchObject({
        ok: false,
        formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
      });
    } finally {
      vi.useRealTimers();
    }
    expect(updateUserById).toHaveBeenNthCalledWith(2, id, { ban_duration: "none" });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("reactivateTechnician", () => {
  const id = authUserId;
  const technical = "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.";

  it("requires the backoffice role and touches nothing for anyone else", async () => {
    requireRole.mockRejectedValue(new AuthError("forbidden"));
    expect(await reactivateTechnician(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Je hebt geen toegang om dit te doen.",
    });
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(transaction).not.toHaveBeenCalled();
    expect(updateUserById).not.toHaveBeenCalled();
  });

  it.each([
    ["unauthenticated", "Je bent niet (meer) aangemeld. Meld je opnieuw aan."],
    ["inactive", "Je account is uitgeschakeld. Neem contact op met kantoor."],
    ["reset-pending", "Je bent niet (meer) aangemeld. Meld je opnieuw aan."],
  ] as const)("refuses a caller who is %s", async (code, formError) => {
    requireRole.mockRejectedValue(new AuthError(code));
    expect(await reactivateTechnician(null, form({ id }))).toMatchObject({ ok: false, formError });
    expect(transaction).not.toHaveBeenCalled();
    expect(updateUserById).not.toHaveBeenCalled();
  });

  it("does not hide unexpected errors of the role check", async () => {
    requireRole.mockRejectedValue(new Error("boom"));
    await expect(reactivateTechnician(null, form({ id }))).rejects.toThrow("boom");
  });

  it.each(["", "not-a-uuid", "x"])("refuses the id %j without a database call", async (bad) => {
    expect(await reactivateTechnician(null, form({ id: bad }))).toMatchObject({
      ok: false,
      formError: "Deze technieker bestaat niet (meer). Laad de pagina opnieuw.",
    });
    expect(await reactivateTechnician(null, new FormData())).toMatchObject({ ok: false });
    expect(transaction).not.toHaveBeenCalled();
  });

  it("switches the technician on, lifts the block in the same transaction and refreshes the list", async () => {
    reactivateTechnicianProfile.mockResolvedValue({
      kind: "reactivated",
      fullName: "Tom Hendrickx",
    });
    // The block is lifted while the transaction callback still runs, so a failure can roll back.
    let liftedInsideTransaction = false;
    updateUserById.mockImplementation(async () => {
      liftedInsideTransaction = transaction.mock.calls.length === 1;
      return { error: null };
    });

    expect(await reactivateTechnician(null, form({ id }))).toEqual({
      ok: true,
      message: "Tom Hendrickx is opnieuw actief. Je kan hem weer taken toewijzen.",
    });
    expect(reactivateTechnicianProfile).toHaveBeenCalledWith(tx, id);
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith(id, { ban_duration: "none" });
    expect(liftedInsideTransaction).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/technicians");
  });

  it("takes the id from the form only and ignores any other field", async () => {
    reactivateTechnicianProfile.mockResolvedValue({
      kind: "reactivated",
      fullName: "Tom Hendrickx",
    });
    await reactivateTechnician(null, form({ id, email: "evil@example.com", fullName: "Evil" }));
    expect(reactivateTechnicianProfile).toHaveBeenCalledWith(tx, id);
    expect(updateUserById).toHaveBeenCalledWith(id, { ban_duration: "none" });
  });

  it.each([
    [{ kind: "not-found" }, "Deze technieker bestaat niet (meer). Laad de pagina opnieuw."],
    [
      { kind: "invited", fullName: "Yana Willems" },
      "Yana Willems heeft de uitnodiging nog niet aanvaard en is niet uitgeschakeld.",
    ],
  ])("refuses %j, changes nothing and lists no users", async (outcome, formError) => {
    reactivateTechnicianProfile.mockResolvedValue(outcome);
    expect(await reactivateTechnician(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError,
    });
    expect(updateUserById).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rolls back and reports a technical problem when lifting the block fails", async () => {
    reactivateTechnicianProfile.mockResolvedValue({
      kind: "reactivated",
      fullName: "Tom Hendrickx",
    });
    updateUserById.mockResolvedValue({
      error: new AuthApiError("boom", 500, "unexpected_failure"),
    });
    expect(await reactivateTechnician(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: technical,
    });
    // No second call: nothing was lifted, so there is nothing to block again.
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith(id, { ban_duration: "none" });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("blocks the account again when the commit fails after the block was lifted", async () => {
    reactivateTechnicianProfile.mockResolvedValue({
      kind: "reactivated",
      fullName: "Tom Hendrickx",
    });
    transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      await callback(tx);
      throw new Error("commit failed");
    });
    expect(await reactivateTechnician(null, form({ id }))).toMatchObject({
      ok: false,
      formError: technical,
    });
    expect(updateUserById).toHaveBeenNthCalledWith(1, id, { ban_duration: "none" });
    expect(updateUserById).toHaveBeenNthCalledWith(2, id, { ban_duration: "87600h" });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("still reports the problem when blocking again fails as well", async () => {
    reactivateTechnicianProfile.mockResolvedValue({
      kind: "reactivated",
      fullName: "Tom Hendrickx",
    });
    transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      await callback(tx);
      throw new Error("commit failed");
    });
    updateUserById
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: new AuthApiError("boom", 500, "unexpected_failure") });
    expect(await reactivateTechnician(null, form({ id }))).toMatchObject({
      ok: false,
      formError: technical,
    });
    expect(updateUserById).toHaveBeenCalledTimes(2);
  });

  it("gives the technical message when the database fails, without personal data in the log", async () => {
    transaction.mockRejectedValue(new Error("db down for tom@frisair.be"));
    expect(await reactivateTechnician(null, form({ id }))).toMatchObject({
      ok: false,
      formError: technical,
    });
    expect(updateUserById).not.toHaveBeenCalled();
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("tom@frisair.be");
  });

  it("logs the technician id when the account cannot be blocked again", async () => {
    reactivateTechnicianProfile.mockResolvedValue({
      kind: "reactivated",
      fullName: "Tom Hendrickx",
    });
    transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      await callback(tx);
      throw new Error("commit failed");
    });
    updateUserById
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: new AuthApiError("boom", 500, "unexpected_failure") });
    await reactivateTechnician(null, form({ id }));
    const logged = JSON.stringify(consoleError.mock.calls);
    expect(logged).toContain(id);
    expect(logged).not.toContain("Tom");
  });

  it("lifts the block when the technician turns out to be active already (ambiguous commit)", async () => {
    reactivateTechnicianProfile.mockResolvedValue({
      kind: "already-active",
      fullName: "Tom Hendrickx",
    });
    expect(await reactivateTechnician(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Tom Hendrickx is al actief. Laad de pagina opnieuw.",
    });
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith(id, { ban_duration: "none" });
  });

  it("repairs the block inside the transaction, while the row lock is still held", async () => {
    reactivateTechnicianProfile.mockResolvedValue({
      kind: "already-active",
      fullName: "Tom Hendrickx",
    });
    let transactionOpen = false;
    let repairedInside = false;
    transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      transactionOpen = true;
      try {
        return await callback(tx);
      } finally {
        transactionOpen = false;
      }
    });
    updateUserById.mockImplementation(async () => {
      repairedInside = transactionOpen;
      return { error: null };
    });
    await reactivateTechnician(null, form({ id }));
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith(id, { ban_duration: "none" });
    expect(repairedInside).toBe(true);
  });

  it("only logs when repairing the block fails: no rollback, no extra attempts", async () => {
    reactivateTechnicianProfile.mockResolvedValue({
      kind: "already-active",
      fullName: "Tom Hendrickx",
    });
    updateUserById.mockResolvedValue({
      error: new AuthApiError("boom", 500, "unexpected_failure"),
    });
    await reactivateTechnician(null, form({ id }));
    expect(updateUserById).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(consoleError.mock.calls)).toContain(id);
  });

  it("gives the same message and logs the id when repairing the block fails", async () => {
    reactivateTechnicianProfile.mockResolvedValue({
      kind: "already-active",
      fullName: "Tom Hendrickx",
    });
    updateUserById.mockResolvedValue({
      error: new AuthApiError("boom", 500, "unexpected_failure"),
    });
    expect(await reactivateTechnician(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Tom Hendrickx is al actief. Laad de pagina opnieuw.",
    });
    expect(JSON.stringify(consoleError.mock.calls)).toContain(id);
  });

  it("rolls back and blocks again when Auth does not answer in time", async () => {
    reactivateTechnicianProfile.mockResolvedValue({
      kind: "reactivated",
      fullName: "Tom Hendrickx",
    });
    vi.useFakeTimers();
    try {
      updateUserById.mockReturnValueOnce(new Promise(() => {}));
      updateUserById.mockResolvedValueOnce({ error: null });
      const result = reactivateTechnician(null, form({ id }));
      await vi.advanceTimersByTimeAsync(AUTH_BAN_TIMEOUT_MS);
      expect(await result).toMatchObject({ ok: false, formError: technical });
    } finally {
      vi.useRealTimers();
    }
    expect(updateUserById).toHaveBeenNthCalledWith(2, id, { ban_duration: "87600h" });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("revokeInvitation", () => {
  const id = authUserId;
  const technical = "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.";
  const revoked = { kind: "revoked", fullName: "Yana Willems" };

  it("requires the backoffice role and touches nothing for anyone else", async () => {
    requireRole.mockRejectedValue(new AuthError("forbidden"));
    expect(await revokeInvitation(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "Je hebt geen toegang om dit te doen.",
    });
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(transaction).not.toHaveBeenCalled();
    expect(updateUserById).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it.each(["unauthenticated", "inactive", "reset-pending"] as const)(
    "refuses a caller who is %s",
    async (code) => {
      requireRole.mockRejectedValue(new AuthError(code));
      expect(await revokeInvitation(null, form({ id }))).toMatchObject({ ok: false });
      expect(transaction).not.toHaveBeenCalled();
      expect(deleteUser).not.toHaveBeenCalled();
    },
  );

  it("does not hide unexpected errors of the role check", async () => {
    requireRole.mockRejectedValue(new Error("boom"));
    await expect(revokeInvitation(null, form({ id }))).rejects.toThrow("boom");
  });

  it.each(["", "not-a-uuid", "x"])("refuses the id %j without a database call", async (bad) => {
    expect(await revokeInvitation(null, form({ id: bad }))).toMatchObject({
      ok: false,
      formError: "Deze technieker bestaat niet (meer). Laad de pagina opnieuw.",
    });
    expect(await revokeInvitation(null, new FormData())).toMatchObject({ ok: false });
    expect(transaction).not.toHaveBeenCalled();
  });

  it("removes the profile, blocks Auth inside the transaction, deletes the account after the commit", async () => {
    revokeInvitationProfile.mockResolvedValue(revoked);
    const order: string[] = [];
    updateUserById.mockImplementation(async () => {
      order.push(`block (inside transaction: ${transaction.mock.calls.length === 1})`);
      return { error: null };
    });
    transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      const result = await callback(tx);
      order.push("commit");
      return result;
    });
    deleteUser.mockImplementation(async () => {
      order.push("delete");
      return { error: null };
    });

    expect(await revokeInvitation(null, form({ id }))).toEqual({
      ok: true,
      message:
        "De uitnodiging van Yana Willems is ingetrokken. De link in de mail werkt niet meer.",
    });
    expect(revokeInvitationProfile).toHaveBeenCalledWith(tx, id);
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith(id, { ban_duration: "87600h" });
    expect(deleteUser).toHaveBeenCalledExactlyOnceWith(id);
    expect(order).toEqual(["block (inside transaction: true)", "commit", "delete"]);
    expect(revalidatePath).toHaveBeenCalledWith("/technicians");
  });

  it("takes the id from the form only and ignores any other field", async () => {
    revokeInvitationProfile.mockResolvedValue(revoked);
    await revokeInvitation(null, form({ id, email: "evil@example.com", fullName: "Evil" }));
    expect(revokeInvitationProfile).toHaveBeenCalledWith(tx, id);
    expect(deleteUser).toHaveBeenCalledWith(id);
  });

  it.each([
    [{ kind: "not-found" }, "Deze technieker bestaat niet (meer). Laad de pagina opnieuw."],
    [
      { kind: "not-pending", fullName: "Yana Willems" },
      "Yana Willems heeft al een wachtwoord gekozen en kan niet meer ingetrokken worden. Laad de pagina opnieuw.",
    ],
    [
      { kind: "has-records", fullName: "Yana Willems" },
      "De uitnodiging van Yana Willems kan niet ingetrokken worden: er hangen nog gegevens aan.",
    ],
  ])("refuses %j and leaves Auth alone", async (outcome, formError) => {
    revokeInvitationProfile.mockResolvedValue(outcome);
    expect(await revokeInvitation(null, form({ id }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError,
    });
    expect(updateUserById).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rolls back, deletes nothing and reports a technical problem when the block fails", async () => {
    revokeInvitationProfile.mockResolvedValue(revoked);
    updateUserById.mockResolvedValue({
      error: new AuthApiError("nope", 500, "unexpected_failure"),
    });
    expect(await revokeInvitation(null, form({ id }))).toMatchObject({
      ok: false,
      formError: technical,
    });
    expect(updateUserById).toHaveBeenCalledTimes(1);
    expect(deleteUser).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  const failingCommit = () =>
    transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      await callback(tx);
      throw new Error("commit failed");
    });

  it("lifts the block again, and deletes nothing, when the commit failed and the profile is still there", async () => {
    revokeInvitationProfile.mockResolvedValue(revoked);
    failingCommit();
    findFirst.mockResolvedValue({ id });
    expect(await revokeInvitation(null, form({ id }))).toMatchObject({
      ok: false,
      formError: technical,
    });
    expect(updateUserById).toHaveBeenNthCalledWith(1, id, { ban_duration: "87600h" });
    expect(updateUserById).toHaveBeenNthCalledWith(2, id, { ban_duration: "none" });
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("keeps the block and deletes the account when the commit did succeed (profile gone)", async () => {
    revokeInvitationProfile.mockResolvedValue(revoked);
    failingCommit();
    findFirst.mockResolvedValue(undefined);
    expect(await revokeInvitation(null, form({ id }))).toEqual({
      ok: true,
      message:
        "De uitnodiging van Yana Willems is ingetrokken. De link in de mail werkt niet meer.",
    });
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith(id, { ban_duration: "87600h" });
    expect(deleteUser).toHaveBeenCalledExactlyOnceWith(id);
    expect(revalidatePath).toHaveBeenCalledWith("/technicians");
  });

  it("leaves the block alone when the profile cannot be read again", async () => {
    revokeInvitationProfile.mockResolvedValue(revoked);
    failingCommit();
    findFirst.mockRejectedValue(new Error("connection lost"));
    expect(await revokeInvitation(null, form({ id }))).toMatchObject({
      ok: false,
      formError: technical,
    });
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith(id, { ban_duration: "87600h" });
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("gives the technical message when the database fails, without personal data in the log", async () => {
    revokeInvitationProfile.mockRejectedValue(new Error("connection to yana@frisair.be lost"));
    expect(await revokeInvitation(null, form({ id }))).toMatchObject({ formError: technical });
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("yana@frisair.be");
    expect(JSON.stringify(consoleError.mock.calls)).toContain(id);
    expect(updateUserById).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("still reports success, and logs only the id, when deleting the blocked account fails", async () => {
    revokeInvitationProfile.mockResolvedValue(revoked);
    deleteUser.mockResolvedValue({
      error: new AuthApiError("Database error for yana@frisair.be", 500, "unexpected_failure"),
    });
    expect(await revokeInvitation(null, form({ id }))).toMatchObject({ ok: true });
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(consoleError.mock.calls)).toContain(id);
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("yana");
    expect(revalidatePath).toHaveBeenCalledWith("/technicians");
  });

  it("deletes the account through a client that cancels slow requests (issue #61)", async () => {
    revokeInvitationProfile.mockResolvedValue(revoked);
    await revokeInvitation(null, form({ id }));
    expect(deleteUser).toHaveBeenCalledTimes(1);
    expect(optionsOfDeletes).toEqual([AUTH_BAN_CLIENT_OPTIONS]);
  });

  it("still reports success when Auth does not answer in time while deleting", async () => {
    revokeInvitationProfile.mockResolvedValue(revoked);
    deleteUser.mockReturnValue(new Promise(() => {}));
    vi.useFakeTimers();
    try {
      const result = revokeInvitation(null, form({ id }));
      await vi.advanceTimersByTimeAsync(AUTH_BAN_TIMEOUT_MS);
      expect(await result).toMatchObject({ ok: true });
    } finally {
      vi.useRealTimers();
    }
    expect(consoleError).toHaveBeenCalledTimes(1);
  });

  it("rolls back and lifts a possibly applied block when Auth does not answer in time", async () => {
    revokeInvitationProfile.mockResolvedValue(revoked);
    findFirst.mockResolvedValue({ id });
    vi.useFakeTimers();
    try {
      updateUserById.mockReturnValueOnce(new Promise(() => {}));
      updateUserById.mockResolvedValueOnce({ error: null });
      const result = revokeInvitation(null, form({ id }));
      await vi.advanceTimersByTimeAsync(AUTH_BAN_TIMEOUT_MS);
      expect(await result).toMatchObject({ ok: false, formError: technical });
    } finally {
      vi.useRealTimers();
    }
    expect(updateUserById).toHaveBeenNthCalledWith(2, id, { ban_duration: "none" });
    expect(deleteUser).not.toHaveBeenCalled();
  });
});

describe("unblockLogin", () => {
  const profileId = "22222222-2222-4222-8222-222222222222";
  const kevin = { email: "kevin@frisair.be", isActive: true, invitePending: false };
  const notActive = {
    ok: false,
    fieldErrors: {},
    formError: "Deze gebruiker is niet (meer) actief. Laad de pagina opnieuw.",
  };
  let consoleInfo: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    existingProfiles.mockResolvedValue([kevin]);
    consoleInfo = vi.spyOn(console, "info").mockImplementation(() => {});
    // Like Drizzle: run the callback with a stand-in transaction, and reject when it throws.
    transaction.mockImplementation((callback: (tx: unknown) => Promise<unknown>) => callback(tx));
  });

  /** Runs the action; a success ends in a redirect, which the mock turns into an error. */
  async function run(fields: Record<string, string> = { profileId }) {
    try {
      return { state: await unblockLogin(null, form(fields)) };
    } catch (error) {
      return { redirect: (error as Error).message };
    }
  }

  describe("who may do it", () => {
    it("checks the backoffice role first and touches nothing for a technician", async () => {
      const refusal = new AuthError("forbidden", "t1");
      requireRole.mockRejectedValue(refusal);
      const { state } = await run();
      expect(audit.denied).toHaveBeenCalledWith(expect.anything(), refusal, {
        operation: "unblockLogin",
        requiredRole: "backoffice",
      });
      expect(audit.record).not.toHaveBeenCalled();
      expect(requireRole).toHaveBeenCalledWith("backoffice");
      expect(state).toEqual({
        ok: false,
        fieldErrors: {},
        formError: "Je hebt geen toegang om dit te doen.",
      });
      expect(existingProfiles).not.toHaveBeenCalled();
      expect(readAuthEmails).not.toHaveBeenCalled();
      expect(clearFailedLoginsOfAccount).not.toHaveBeenCalled();
    });

    it.each([
      ["unauthenticated", "Je bent niet (meer) aangemeld. Meld je opnieuw aan."],
      ["password-pending", "Je bent niet (meer) aangemeld. Meld je opnieuw aan."],
      ["inactive", "Je account is uitgeschakeld. Neem contact op met kantoor."],
    ] as const)("refuses a caller who is %s", async (code, formError) => {
      requireRole.mockRejectedValue(new AuthError(code));
      expect((await run()).state).toMatchObject({ ok: false, formError });
      expect(clearFailedLoginsOfAccount).not.toHaveBeenCalled();
    });

    it("does not hide unexpected errors of the role check", async () => {
      requireRole.mockRejectedValue(new Error("boom"));
      await expect(unblockLogin(null, form({ profileId }))).rejects.toThrow("boom");
    });
  });

  describe("validation of the id (K10: no typed e-mail address)", () => {
    it.each([
      ["missing", {}],
      ["empty", { profileId: "" }],
      ["not an id", { profileId: "kevin" }],
      ["an e-mail address", { profileId: "kevin@frisair.be" }],
      ["an id with extra text", { profileId: `${profileId} ` }],
      ["an id that is nearly valid", { profileId: "22222222-2222-4222-8222-22222222222" }],
    ])(
      "refuses %s with the same answer as an unknown profile, without any lookup",
      async (_n, fields) => {
        const { state } = await run(fields);
        expect(state).toEqual(notActive);
        expect(existingProfiles).not.toHaveBeenCalled();
        expect(clearFailedLoginsOfAccount).not.toHaveBeenCalled();
      },
    );

    it("ignores an e-mail address in another field: only profileId is read", async () => {
      const { state } = await run({ email: "kevin@frisair.be", id: profileId });
      expect(state).toEqual(notActive);
      expect(clearFailedLoginsOfAccount).not.toHaveBeenCalled();
    });
  });

  describe("which profiles", () => {
    it.each([
      ["does not exist", []],
      ["is switched off", [{ ...kevin, isActive: false }]],
      ["has not accepted the invitation", [{ ...kevin, invitePending: true }]],
    ])("refuses a profile that %s with the same answer, and wipes nothing", async (_n, rows) => {
      existingProfiles.mockResolvedValue(rows);
      const { state } = await run();
      expect(state).toEqual(notActive);
      expect(readAuthEmails).not.toHaveBeenCalled();
      expect(clearFailedLoginsOfAccount).not.toHaveBeenCalled();
      expect(consoleInfo).not.toHaveBeenCalled();
      expect(revalidatePath).not.toHaveBeenCalled();
    });

    it("does not reveal anything about the profile in a refusal", async () => {
      existingProfiles.mockResolvedValue([{ ...kevin, isActive: false }]);
      const answer = JSON.stringify((await run()).state);
      expect(answer).not.toContain("kevin@frisair.be");
      expect(answer).not.toContain(profileId);
    });
  });

  describe("lifting the block", () => {
    it("wipes the attempts of the address of the profile, then refreshes and redirects with the id", async () => {
      const result = await run();
      expect(clearFailedLoginsOfAccount).toHaveBeenCalledTimes(1);
      expect(clearFailedLoginsOfAccount).toHaveBeenCalledWith(["kevin@frisair.be"], tx);
      expect(readAuthEmails).toHaveBeenCalledWith(expect.anything(), [profileId]);
      expect(revalidatePath).toHaveBeenCalledWith("/technicians");
      expect(result).toEqual({ redirect: `NEXT_REDIRECT:/technicians?unblocked=${profileId}` });
    });

    it("also wipes the address in Supabase Auth when it differs from the profile (issue #141)", async () => {
      readAuthEmails.mockResolvedValue(new Map([[profileId, "Kevin.Wouters@frisair.be"]]));
      await run();
      expect(clearFailedLoginsOfAccount).toHaveBeenCalledWith(
        ["kevin@frisair.be", "Kevin.Wouters@frisair.be"],
        tx,
      );
    });

    it("asks for the same address once when Auth only differs in capitals or spaces", async () => {
      readAuthEmails.mockResolvedValue(new Map([[profileId, " Kevin@FrisAir.be "]]));
      await run();
      expect(clearFailedLoginsOfAccount).toHaveBeenCalledWith(["kevin@frisair.be"], tx);
    });

    it("works for an office colleague as well, and for oneself", async () => {
      existingProfiles.mockResolvedValue([{ ...kevin, email: "sofie@frisair.be" }]);
      const result = await run();
      expect(clearFailedLoginsOfAccount).toHaveBeenCalledWith(["sofie@frisair.be"], tx);
      expect(result.redirect).toContain("/technicians?unblocked=");
    });

    it("gives the same success when there was nothing to lift any more (idempotent)", async () => {
      clearFailedLoginsOfAccount.mockResolvedValue(undefined);
      const first = await run();
      const second = await run();
      expect(second).toEqual(first);
    });

    it("writes login_unblocked in the same transaction as the lifting: who and which profile, nothing else", async () => {
      readAuthEmails.mockResolvedValue(new Map([[profileId, "auth@frisair.be"]]));
      await run();
      expect(audit.record).toHaveBeenCalledTimes(1);
      expect(audit.record).toHaveBeenCalledWith(tx, {
        action: "login_unblocked",
        outcome: "success",
        actorId: sofie.id,
        objectId: profileId,
      });
      // The event and the lifting are in the one transaction that `db.transaction` opened.
      expect(transaction).toHaveBeenCalledTimes(1);
      expect(clearFailedLoginsOfAccount.mock.calls[0]?.[1]).toBe(audit.record.mock.calls[0]?.[0]);
      expect(JSON.stringify(audit.record.mock.calls)).not.toMatch(
        /frisair\.be|@|\d+\.\d+\.\d+\.\d+/,
      );
      // The old line in the server log is gone: the audit log has it now.
      expect(consoleInfo).not.toHaveBeenCalled();
    });

    it("lifts nothing for good when the event cannot be written (the transaction fails)", async () => {
      audit.record.mockRejectedValue(new Error("audit insert failed"));
      const result = await run();
      expect(result.state).toMatchObject({
        ok: false,
        formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
      });
      expect(revalidatePath).not.toHaveBeenCalled();
    });

    it("writes no event for a refused profile", async () => {
      existingProfiles.mockResolvedValue([{ ...kevin, isActive: false }]);
      await run();
      expect(audit.record).not.toHaveBeenCalled();
    });
  });

  describe("when something fails", () => {
    it("says it did not work, keeps the dialog's page as it is, and logs without an address", async () => {
      clearFailedLoginsOfAccount.mockRejectedValue(
        Object.assign(new Error("connection to kevin@frisair.be failed"), { code: "ECONNRESET" }),
      );
      const result = await run();
      expect(result.state).toEqual({
        ok: false,
        fieldErrors: {},
        formError: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw.",
      });
      expect(revalidatePath).not.toHaveBeenCalled();
      expect(consoleInfo).not.toHaveBeenCalled();
      expect(JSON.stringify(consoleError.mock.calls)).not.toContain("kevin@frisair.be");
    });

    it("says the same when reading the profile fails", async () => {
      existingProfiles.mockRejectedValue(new Error("database down"));
      expect((await run()).state).toMatchObject({ ok: false });
      expect(clearFailedLoginsOfAccount).not.toHaveBeenCalled();
    });
  });
});

// ADR-0007: what the technician actions write to the audit log. The effect of these actions lies at
// Supabase Auth, so the event comes after the change and a failing log never fails the action
// (`tryRecordAuditEvent`); only `unblockLogin` (our own table) writes in its transaction, tested above.
describe("the audit log (ADR-0007)", () => {
  const id = authUserId;
  const pending = {
    id,
    email: "yana@frisair.be",
    fullName: "Yana Willems",
    role: "technician",
    isActive: true,
    invitePending: true,
  };

  it("notes technician_invited with who invited and the new profile, no name and no address", async () => {
    await inviteTechnician(null, form(valid));
    expect(audit.tryRecord).toHaveBeenCalledTimes(1);
    expect(audit.tryRecord).toHaveBeenCalledWith(expect.anything(), {
      action: "technician_invited",
      outcome: "success",
      actorId: "s1",
      objectId: authUserId,
    });
    expect(JSON.stringify(audit.tryRecord.mock.calls)).not.toMatch(/kevin|frisair|@/i);
  });

  it.each([
    ["a profile with this address exists", () => existingProfiles.mockResolvedValue([{ id: "x" }])],
    [
      "Auth refuses the address",
      () =>
        inviteUserByEmail.mockResolvedValue({
          data: { user: null },
          error: new AuthApiError("nope", 500, "unexpected_failure"),
        }),
    ],
    ["a lost race", () => returning.mockResolvedValue([])],
  ])("notes no invitation when %s", async (_name, arrange) => {
    arrange();
    await inviteTechnician(null, form(valid));
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });

  it("notes invitation_resent after the mail went out", async () => {
    findFirst.mockResolvedValue(pending);
    await resendInvite(null, form({ id }));
    expect(audit.tryRecord).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
      action: "invitation_resent",
      outcome: "success",
      actorId: "s1",
      objectId: id,
    });
  });

  it("notes nothing when the invitation could not be resent", async () => {
    findFirst.mockResolvedValue(pending);
    inviteUserByEmail.mockResolvedValue({
      data: { user: null },
      error: new AuthApiError("nope", 500, "unexpected_failure"),
    });
    await resendInvite(null, form({ id }));
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });

  /** The calls in the order they happened, to see that the event comes before the block and inside the transaction. */
  function trackOrder() {
    const order: string[] = [];
    let inside = false;
    transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      inside = true;
      try {
        return await callback(tx);
      } finally {
        inside = false;
        order.push("transaction ended");
      }
    });
    updateUserById.mockImplementation(async (_id: string, attributes: { ban_duration: string }) => {
      order.push(`ban ${attributes.ban_duration}${inside ? " (inside)" : ""}`);
      return { error: null };
    });
    audit.record.mockImplementation(async (db: unknown, event: { action: string }) => {
      order.push(`event ${event.action}${db === tx && inside ? " (inside, with tx)" : ""}`);
    });
    return order;
  }

  it("writes technician_deactivated inside the transaction, before the block of the Auth account", async () => {
    deactivateTechnicianProfile.mockResolvedValue({ kind: "deactivated", fullName: "Bram Claes" });
    const order = trackOrder();
    await deactivateTechnician(null, form({ id }));
    expect(order).toEqual([
      "event technician_deactivated (inside, with tx)",
      "ban 87600h (inside)",
      "transaction ended",
    ]);
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(tx, {
      action: "technician_deactivated",
      outcome: "success",
      actorId: "s1",
      objectId: id,
    });
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });

  it("does not switch the technician off when the event cannot be written: Auth is never touched", async () => {
    deactivateTechnicianProfile.mockResolvedValue({ kind: "deactivated", fullName: "Bram Claes" });
    audit.record.mockRejectedValue(new Error("audit down"));
    const state = await deactivateTechnician(null, form({ id }));
    expect(state?.ok).toBe(false);
    expect(updateUserById).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rolls the event back with the transaction when the block fails: nothing is lifted afterwards", async () => {
    deactivateTechnicianProfile.mockResolvedValue({ kind: "deactivated", fullName: "Bram Claes" });
    const order = trackOrder();
    updateUserById.mockImplementation(async () => {
      order.push("ban failed (inside)");
      return { error: new AuthApiError("nope", 500, "unexpected_failure") };
    });
    const state = await deactivateTechnician(null, form({ id }));
    expect(state?.ok).toBe(false);
    expect(order).toEqual([
      "event technician_deactivated (inside, with tx)",
      "ban failed (inside)",
      "transaction ended",
    ]);
    expect(updateUserById).toHaveBeenCalledTimes(1);
  });

  it("writes nothing when the technician was switched off already", async () => {
    deactivateTechnicianProfile.mockResolvedValue({ kind: "already-disabled", fullName: "Bram" });
    await deactivateTechnician(null, form({ id }));
    expect(audit.record).not.toHaveBeenCalled();
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });

  it("writes technician_reactivated inside the transaction, before the block is lifted", async () => {
    reactivateTechnicianProfile.mockResolvedValue({ kind: "reactivated", fullName: "Tom" });
    const order = trackOrder();
    await reactivateTechnician(null, form({ id }));
    expect(order).toEqual([
      "event technician_reactivated (inside, with tx)",
      "ban none (inside)",
      "transaction ended",
    ]);
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(tx, {
      action: "technician_reactivated",
      outcome: "success",
      actorId: "s1",
      objectId: id,
    });
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });

  it("does not switch the technician on when the event cannot be written: Auth is never touched", async () => {
    reactivateTechnicianProfile.mockResolvedValue({ kind: "reactivated", fullName: "Tom" });
    audit.record.mockRejectedValue(new Error("audit down"));
    const state = await reactivateTechnician(null, form({ id }));
    expect(state?.ok).toBe(false);
    expect(updateUserById).not.toHaveBeenCalled();
  });

  it("rolls the event back with the transaction when lifting the block fails", async () => {
    reactivateTechnicianProfile.mockResolvedValue({ kind: "reactivated", fullName: "Tom" });
    const order = trackOrder();
    updateUserById.mockImplementation(async () => {
      order.push("ban failed (inside)");
      return { error: new AuthApiError("nope", 500, "unexpected_failure") };
    });
    const state = await reactivateTechnician(null, form({ id }));
    expect(state?.ok).toBe(false);
    expect(order).toEqual([
      "event technician_reactivated (inside, with tx)",
      "ban failed (inside)",
      "transaction ended",
    ]);
    expect(updateUserById).toHaveBeenCalledTimes(1);
  });

  it("writes nothing when the technician was active already", async () => {
    reactivateTechnicianProfile.mockResolvedValue({ kind: "already-active", fullName: "Tom" });
    await reactivateTechnician(null, form({ id }));
    expect(audit.record).not.toHaveBeenCalled();
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });

  it("writes invitation_revoked inside the transaction of the revoke, before the block", async () => {
    revokeInvitationProfile.mockResolvedValue({ kind: "revoked", fullName: "Yana Willems" });
    const order = trackOrder();
    await revokeInvitation(null, form({ id }));
    expect(order).toEqual([
      "event invitation_revoked (inside, with tx)",
      "ban 87600h (inside)",
      "transaction ended",
    ]);
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(tx, {
      action: "invitation_revoked",
      outcome: "success",
      actorId: "s1",
      objectId: id,
    });
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });

  it("keeps the invitation when the event cannot be written: Auth is never touched", async () => {
    revokeInvitationProfile.mockResolvedValue({ kind: "revoked", fullName: "Yana Willems" });
    audit.record.mockRejectedValue(new Error("audit down"));
    findFirst.mockResolvedValue({ id });
    const state = await revokeInvitation(null, form({ id }));
    expect(state?.ok).toBe(false);
    expect(updateUserById).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("writes no second event when the commit seemed to fail but the profile is gone: the event was in that transaction", async () => {
    revokeInvitationProfile.mockResolvedValue({ kind: "revoked", fullName: "Yana Willems" });
    transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      await callback(tx);
      throw new Error("commit failed");
    });
    findFirst.mockResolvedValue(undefined);
    const state = await revokeInvitation(null, form({ id }));
    expect(state?.ok).toBe(true);
    expect(audit.record).toHaveBeenCalledTimes(1);
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });

  it("keeps the invitation when the commit failed and the profile is still there", async () => {
    revokeInvitationProfile.mockResolvedValue({ kind: "revoked", fullName: "Yana Willems" });
    transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) => {
      await callback(tx);
      throw new Error("commit failed");
    });
    findFirst.mockResolvedValue({ id });
    await revokeInvitation(null, form({ id }));
    expect(audit.tryRecord).not.toHaveBeenCalled();
    expect(updateUserById).toHaveBeenLastCalledWith(id, { ban_duration: "none" });
  });

  it.each([
    ["inviteTechnician", () => inviteTechnician(null, form(valid))],
    ["resendInvite", () => resendInvite(null, form({ id }))],
    ["deactivateTechnician", () => deactivateTechnician(null, form({ id }))],
    ["reactivateTechnician", () => reactivateTechnician(null, form({ id }))],
    ["revokeInvitation", () => revokeInvitation(null, form({ id }))],
  ])("%s notes access_denied for a signed-in user with the wrong role", async (name, call) => {
    const refusal = new AuthError("forbidden", "t1");
    requireRole.mockRejectedValue(refusal);
    await call();
    expect(audit.denied).toHaveBeenCalledExactlyOnceWith(expect.anything(), refusal, {
      operation: name,
      requiredRole: "backoffice",
    });
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });
});
