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

const { resetPasswordForEmail, findProfile, after, afterTasks } = vi.hoisted(() => ({
  resetPasswordForEmail: vi.fn(),
  findProfile: vi.fn(),
  after: vi.fn(),
  afterTasks: [] as (() => Promise<void>)[],
}));
vi.mock("@/lib/supabase/credentials", () => ({
  createSupabaseCredentialsClient: () => ({ auth: { resetPasswordForEmail } }),
}));
vi.mock("@/db/client", () => ({
  getDb: () => ({ query: { profiles: { findFirst: findProfile } } }),
}));
// The counter (ADR-0005) is tested in `attempt-limiter.db.test.ts`; here only what the action does with it.
const { reservePasswordResetRequest, getClientIp } = vi.hoisted(() => ({
  reservePasswordResetRequest: vi.fn(),
  getClientIp: vi.fn(),
}));
vi.mock("@/lib/auth/attempt-limiter", () => ({ reservePasswordResetRequest, getClientIp }));
// `after` runs the work after the response; the tests collect it and run it when they want.
vi.mock("next/server", () => ({ after }));

import { requestPasswordReset, type ForgotPasswordState } from "./actions";

const SENT: ForgotPasswordState = { sent: true };
const EMAIL = "sofie@frisair.be";

function form(email: string | undefined): FormData {
  const data = new FormData();
  if (email !== undefined) {
    data.set("email", email);
  }
  return data;
}

/** Posts the form and then lets the work after the response finish. */
async function request(email: string | undefined) {
  const answer = await requestPasswordReset(null, form(email));
  for (const task of afterTasks.splice(0)) {
    await task();
  }
  return answer;
}

const activeProfile = { id: "u1", email: EMAIL, isActive: true, role: "backoffice" };

let consoleError: ReturnType<typeof vi.spyOn>;
let consoleWarn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  afterTasks.length = 0;
  after.mockImplementation((task: () => Promise<void>) => {
    afterTasks.push(task);
  });
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubEnv("SITE_URL", "http://localhost:3000");
  findProfile.mockResolvedValue(activeProfile);
  getClientIp.mockResolvedValue("203.0.113.7");
  reservePasswordResetRequest.mockResolvedValue({ allowed: true });
  resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
});

describe("requestPasswordReset: the same answer for everybody", () => {
  it("sends the mail to an active user and says it was sent", async () => {
    expect(await request(EMAIL)).toEqual(SENT);
    expect(resetPasswordForEmail).toHaveBeenCalledWith(EMAIL, {
      // From SITE_URL, never from the request.
      redirectTo: "http://localhost:3000/auth/confirm",
    });
  });

  it.each([
    ["an active user", activeProfile],
    ["an address without a profile", undefined],
    ["a deactivated user", { ...activeProfile, isActive: false }],
  ])("gives exactly the same answer for %s", async (_name, profile) => {
    findProfile.mockResolvedValue(profile);
    expect(await request(EMAIL)).toStrictEqual(SENT);
  });

  it.each([
    ["an address without a profile", undefined],
    ["a deactivated user", { ...activeProfile, isActive: false }],
  ])("asks Supabase for no mail for %s", async (_name, profile) => {
    findProfile.mockResolvedValue(profile);
    await request(EMAIL);
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("does the work after the response, so the answer is no faster for an unknown address", async () => {
    const answer = await requestPasswordReset(null, form(EMAIL));
    expect(answer).toEqual(SENT);
    expect(after).toHaveBeenCalledTimes(1);
    // Nothing has happened yet when the answer is given.
    expect(findProfile).not.toHaveBeenCalled();
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("looks the address up case-insensitively and trims it", async () => {
    expect(await request("  Sofie@FrisAir.be ")).toEqual(SENT);
    expect(resetPasswordForEmail).toHaveBeenCalledWith(EMAIL, expect.anything());
  });

  it("uses the address as stored in the profile for the mail", async () => {
    findProfile.mockResolvedValue({ ...activeProfile, email: "Sofie@frisair.be" });
    await request("sofie@frisair.be");
    expect(resetPasswordForEmail).toHaveBeenCalledWith("Sofie@frisair.be", expect.anything());
  });
});

describe("requestPasswordReset: errors of Supabase never reach the screen", () => {
  it.each([
    [
      "the interval of one mail per minute",
      new AuthApiError("wait", 429, "over_email_send_rate_limit"),
    ],
    ["the request limit", new AuthApiError("slow down", 429, "over_request_rate_limit")],
  ])("gives the same answer when Supabase refuses because of %s", async (_name, error) => {
    resetPasswordForEmail.mockResolvedValue({ data: null, error });
    expect(await request(EMAIL)).toStrictEqual(SENT);
    expect(consoleWarn).toHaveBeenCalledTimes(1);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it.each([
    ["a server error", new AuthApiError("Error sending recovery email", 500, "unexpected_failure")],
    ["a network failure", new AuthRetryableFetchError("fetch failed", 0)],
  ])("gives the same answer after %s, and logs it without the address", async (_name, error) => {
    resetPasswordForEmail.mockResolvedValue({ data: null, error });
    expect(await request(EMAIL)).toStrictEqual(SENT);
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(EMAIL);
  });

  it("gives the same answer when the database fails, and logs no address", async () => {
    findProfile.mockRejectedValue(new Error(`db down while looking for ${EMAIL}`));
    expect(await request(EMAIL)).toStrictEqual(SENT);
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(EMAIL);
  });

  it("gives the same answer, and logs the cause, when SITE_URL is not set", async () => {
    vi.stubEnv("SITE_URL", "");
    expect(await request(EMAIL)).toStrictEqual(SENT);
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledTimes(1);
  });
});

describe("requestPasswordReset: validation", () => {
  it.each([
    ["nothing", undefined, "Vul je e-mailadres in."],
    ["an empty address", "", "Vul je e-mailadres in."],
    ["only spaces", "   ", "Vul je e-mailadres in."],
    ["no address", "geen-adres", "Vul een geldig e-mailadres in."],
    ["half an address", "sofie@", "Vul een geldig e-mailadres in."],
  ])("refuses %s with a field error, and does nothing else", async (_name, email, message) => {
    expect(await request(email)).toEqual({
      sent: false,
      email: email ?? "",
      fieldErrors: { email: message },
    });
    expect(after).not.toHaveBeenCalled();
    expect(findProfile).not.toHaveBeenCalled();
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
  });
});

describe("requestPasswordReset: limit per address and per IP address (ADR-0005)", () => {
  it("counts the request with the normalised address and the IP address, for a known address", async () => {
    await request("  Sofie@FrisAir.be ");
    expect(reservePasswordResetRequest).toHaveBeenCalledWith(EMAIL, "203.0.113.7");
  });

  it("counts an address that does not exist in exactly the same way", async () => {
    findProfile.mockResolvedValue(undefined);
    await request("niemand@frisair.be");
    expect(reservePasswordResetRequest).toHaveBeenCalledWith("niemand@frisair.be", "203.0.113.7");
  });

  it("over the limit: the same answer as always, no mail, no look at the profile", async () => {
    const normal = await request(EMAIL);
    expect(resetPasswordForEmail).toHaveBeenCalledTimes(1);
    resetPasswordForEmail.mockClear();
    findProfile.mockClear();

    reservePasswordResetRequest.mockResolvedValue({ allowed: false });
    const limited = await request(EMAIL);
    expect(limited).toEqual(normal);
    expect(limited).toEqual(SENT);
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
    expect(findProfile).not.toHaveBeenCalled();
  });

  it("does not show a block, also not as a field error, and logs nothing that names the address", async () => {
    reservePasswordResetRequest.mockResolvedValue({ allowed: false });
    expect(await request(EMAIL)).toEqual(SENT);
    expect(JSON.stringify([consoleError.mock.calls, consoleWarn.mock.calls])).not.toContain(EMAIL);
  });

  it("answers the same, and only logs, when the counter itself fails", async () => {
    reservePasswordResetRequest.mockRejectedValue(new Error("database down"));
    expect(await request(EMAIL)).toEqual(SENT);
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalled();
  });

  it("does not count a malformed address (it gets a field error before anything is stored)", async () => {
    const answer = await request("geen-adres");
    expect(answer).toMatchObject({ sent: false });
    expect(reservePasswordResetRequest).not.toHaveBeenCalled();
  });
});

describe("requestPasswordReset: the audit log (ADR-0007)", () => {
  it("notes a request of a known address with the profile as object, and no address", async () => {
    await request(EMAIL);
    expect(audit.tryRecord).toHaveBeenCalledTimes(1);
    expect(audit.tryRecord).toHaveBeenCalledWith(expect.anything(), {
      action: "password_reset_requested",
      outcome: "success",
      objectId: "u1",
    });
    expect(JSON.stringify(audit.tryRecord.mock.calls)).not.toContain(EMAIL);
    expect(JSON.stringify(audit.tryRecord.mock.calls)).not.toContain("203.0.113.7");
  });

  it.each([
    ["an address without a profile", undefined],
    ["a deactivated user", { ...activeProfile, isActive: false }],
  ])("notes a request for %s as well, so the log shows no difference", async (_name, profile) => {
    findProfile.mockResolvedValue(profile);
    await request(EMAIL);
    expect(audit.tryRecord).toHaveBeenCalledWith(expect.anything(), {
      action: "password_reset_requested",
      outcome: "success",
      objectId: profile?.id ?? null,
    });
  });

  it.each(["account", "ip"] as const)(
    "notes a refusal by the %s rule through the once-per-hour writer",
    async (rule) => {
      reservePasswordResetRequest.mockResolvedValue({ allowed: false, rule });
      await request(EMAIL);
      expect(audit.resetRefused).toHaveBeenCalledWith(expect.anything(), rule);
      expect(audit.tryRecord).not.toHaveBeenCalled();
      expect(JSON.stringify(audit.resetRefused.mock.calls)).not.toContain(EMAIL);
    },
  );

  it("notes nothing for a malformed address", async () => {
    await request("geen-adres");
    expect(audit.tryRecord).not.toHaveBeenCalled();
    expect(audit.resetRefused).not.toHaveBeenCalled();
  });
});
