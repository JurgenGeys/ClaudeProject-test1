import { describe, expect, it, vi } from "vitest";

import {
  assertSameTarget,
  buildCreateUserParams,
  buildResetPasswordParams,
  parseArgs,
  readEnv,
  ScriptError,
  seedBackoffice,
  type SeedDeps,
} from "./seed-backoffice.mjs";

const input = {
  role: "backoffice" as const,
  resetPassword: false,
  fullName: "Sofie Peeters",
  email: "sofie@example.be",
};
const technician = {
  role: "technician" as const,
  resetPassword: false,
  fullName: "Jan Janssens",
  email: "jan@example.be",
};

function fakeDeps(overrides: Partial<SeedDeps> = {}): SeedDeps {
  return {
    checkDatabase: vi.fn().mockResolvedValue(undefined),
    findAuthUser: vi.fn().mockResolvedValue(null),
    createAuthUser: vi.fn().mockResolvedValue("user-id"),
    ensureProfile: vi.fn().mockResolvedValue({
      created: true,
      role: "backoffice",
      isActive: true,
      invitePending: false,
    }),
    setAuthPassword: vi.fn().mockResolvedValue(undefined),
    completeInvite: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe("parseArgs", () => {
  it("reads name and e-mail, and lowercases the e-mail", () => {
    expect(parseArgs(["Sofie Peeters", "Sofie@Example.be"])).toEqual(input);
  });

  it("reads the role option for a technician", () => {
    expect(parseArgs(["--role=technician", "Jan Janssens", "Jan@Example.be"])).toEqual(technician);
  });

  it("reads --reset-password for a technician only", () => {
    expect(
      parseArgs(["--role=technician", "Jan Janssens", "jan@example.be", "--reset-password"]),
    ).toEqual({ ...technician, resetPassword: true });
    expect(() => parseArgs(["Sofie", "sofie@example.be", "--reset-password"])).toThrow(
      /only applies to a technician/,
    );
  });

  it("rejects an unknown role", () => {
    expect(() => parseArgs(["--role=admin", "Jan", "jan@example.be"])).toThrow(/role must be/);
    expect(() => parseArgs(["--other", "Jan", "jan@example.be"])).toThrow(ScriptError);
  });

  it.each([[[]], [["Sofie"]], [["", "sofie@example.be"]], [["Sofie", "not-an-email"]]])(
    "rejects %j with a short usage message",
    (args) => {
      expect(() => parseArgs(args)).toThrow(ScriptError);
      expect(() => parseArgs(args)).toThrow(/Usage: pnpm seed:backoffice/);
    },
  );

  it("rejects extra arguments", () => {
    expect(() => parseArgs(["Sofie", "sofie@example.be", "extra"])).toThrow(ScriptError);
  });
});

describe("readEnv", () => {
  const complete = {
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
    SUPABASE_SECRET_KEY: "sb_secret_test",
    DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
  };

  it("returns the settings", () => {
    expect(readEnv(complete)).toEqual({
      supabaseUrl: "http://127.0.0.1:54321",
      secretKey: "sb_secret_test",
      databaseUrl: complete.DATABASE_URL,
      password: undefined,
    });
  });

  it("names every missing variable in one readable message", () => {
    expect(() => readEnv({ DATABASE_URL: complete.DATABASE_URL })).toThrow(
      /Missing environment variable\(s\): NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY\./,
    );
  });

  it("reads the password variable that belongs to the role", () => {
    const env = {
      ...complete,
      SEED_BACKOFFICE_PASSWORD: "backoffice-password",
      SEED_TECHNICIAN_PASSWORD: "technician-password",
    };
    expect(readEnv(env).password).toBe("backoffice-password");
    expect(readEnv(env, "technician").password).toBe("technician-password");
    expect(readEnv(complete, "technician").password).toBeUndefined();
  });

  it("accepts a hosted project whose database connection belongs to it", () => {
    expect(() =>
      readEnv({
        ...complete,
        NEXT_PUBLIC_SUPABASE_URL: "https://abcdefgh.supabase.co",
        DATABASE_URL:
          "postgresql://postgres.abcdefgh:pw@aws-0-eu-central-1.pooler.supabase.com:5432/postgres",
      }),
    ).not.toThrow();
  });

  it("refuses a hosted project combined with the database of another project", () => {
    expect(() =>
      readEnv({
        ...complete,
        NEXT_PUBLIC_SUPABASE_URL: "https://abcdefgh.supabase.co",
        DATABASE_URL:
          "postgresql://postgres.zzzzzzzz:pw@aws-0-eu-central-1.pooler.supabase.com:5432/postgres",
      }),
    ).toThrow(/another project/);
    expect(() =>
      readEnv({
        ...complete,
        NEXT_PUBLIC_SUPABASE_URL: "https://abcdefgh.supabase.co",
      }),
    ).toThrow(/another project/);
  });

  it("is strict about the project ref in the database connection", () => {
    const url = "https://abcdefgh.supabase.co";
    const pooler = (user: string) => `postgresql://${user}:pw@pooler.supabase.com:5432/postgres`;
    expect(() => assertSameTarget(url, pooler("postgres.abcdefgh"))).not.toThrow();
    expect(() =>
      assertSameTarget(url, "postgresql://postgres:pw@db.abcdefgh.supabase.co:5432/postgres"),
    ).not.toThrow();
    // The ref must be the end of the user name, not just somewhere in it or in another host.
    expect(() => assertSameTarget(url, pooler("postgres.abcdefgh2"))).toThrow(/another project/);
    expect(() => assertSameTarget(url, pooler("abcdefgh.postgres"))).toThrow(/another project/);
    expect(() =>
      assertSameTarget(url, "postgresql://postgres:pw@abcdefgh.evil.example:5432/postgres"),
    ).toThrow(/another project/);
  });

  it("explains a DATABASE_URL that does not parse", () => {
    expect(() =>
      assertSameTarget("http://127.0.0.1:54321", "postgresql://postgres:p%ss@host:99999/postgres"),
    ).toThrow(/percent-encoded/);
  });

  it("explains a user name with a broken percent sequence instead of a URIError", () => {
    const run = () =>
      assertSameTarget(
        "https://abcdefgh.supabase.co",
        "postgresql://postgres.abcdefgh%zz:pw@db.abcdefgh.supabase.co:5432/postgres",
      );
    expect(run).toThrow(ScriptError);
    expect(run).toThrow(/user name in DATABASE_URL is not valid/);
  });

  it("rejects an invalid URL", () => {
    expect(() => readEnv({ ...complete, NEXT_PUBLIC_SUPABASE_URL: "nope" })).toThrow(
      /not a valid URL/,
    );
  });
});

describe("seedBackoffice", () => {
  it("creates the Auth user and the profile, and hands over the generated password", async () => {
    const deps = fakeDeps();
    const onGeneratedPassword = vi.fn();
    const result = await seedBackoffice(deps, input, { onGeneratedPassword });

    expect(result).toEqual({
      authUser: "created",
      profile: "created",
      passwordReset: false,
      warnings: [],
    });
    expect(onGeneratedPassword).toHaveBeenCalledTimes(1);
    const password = onGeneratedPassword.mock.calls[0][0] as string;
    expect(password).toHaveLength(24);
    expect(deps.createAuthUser).toHaveBeenCalledWith({ ...input, password });
    expect(deps.ensureProfile).toHaveBeenCalledWith({
      ...input,
      id: "user-id",
      invitePending: false,
    });
  });

  it("uses the given password and reports no generated one", async () => {
    const deps = fakeDeps();
    const onGeneratedPassword = vi.fn();
    await seedBackoffice(deps, input, { password: "a-long-enough-password", onGeneratedPassword });

    expect(onGeneratedPassword).not.toHaveBeenCalled();
    expect(deps.createAuthUser).toHaveBeenCalledWith({
      ...input,
      password: "a-long-enough-password",
    });
  });

  it("rejects a password that is too short before touching anything", async () => {
    const deps = fakeDeps();
    await expect(seedBackoffice(deps, input, { password: "short" })).rejects.toThrow(
      /at least 12 characters/,
    );
    expect(deps.checkDatabase).not.toHaveBeenCalled();
    expect(deps.createAuthUser).not.toHaveBeenCalled();
  });

  it("creates no Auth user when the database check fails", async () => {
    const deps = fakeDeps({
      checkDatabase: vi.fn().mockRejectedValue(new ScriptError("Run `pnpm db:migrate` first.")),
    });
    const onGeneratedPassword = vi.fn();

    await expect(seedBackoffice(deps, input, { onGeneratedPassword })).rejects.toThrow(
      /db:migrate/,
    );
    expect(deps.findAuthUser).not.toHaveBeenCalled();
    expect(deps.createAuthUser).not.toHaveBeenCalled();
    expect(onGeneratedPassword).not.toHaveBeenCalled();
  });

  it("still hands over the generated password when creating the profile fails", async () => {
    const deps = fakeDeps({ ensureProfile: vi.fn().mockRejectedValue(new Error("insert failed")) });
    const onGeneratedPassword = vi.fn();

    await expect(seedBackoffice(deps, input, { onGeneratedPassword })).rejects.toThrow(
      "insert failed",
    );
    expect(deps.createAuthUser).toHaveBeenCalledTimes(1);
    expect(onGeneratedPassword).toHaveBeenCalledTimes(1);
    expect(onGeneratedPassword).toHaveBeenCalledWith(
      (deps.createAuthUser as ReturnType<typeof vi.fn>).mock.calls[0][0].password,
    );
  });

  it("is idempotent: an existing user and profile are left alone", async () => {
    const deps = fakeDeps({
      findAuthUser: vi.fn().mockResolvedValue({ id: "existing-id", invitedByApp: false }),
      ensureProfile: vi.fn().mockResolvedValue({
        created: false,
        role: "backoffice",
        isActive: true,
        invitePending: false,
      }),
    });
    const result = await seedBackoffice(deps, input);

    expect(result).toEqual({
      authUser: "existing",
      profile: "existing",
      passwordReset: false,
      warnings: [],
    });
    expect(deps.createAuthUser).not.toHaveBeenCalled();
  });

  it("warns when an existing Auth user without profile becomes backoffice", async () => {
    const deps = fakeDeps({
      findAuthUser: vi.fn().mockResolvedValue({ id: "existing-id", invitedByApp: false }),
    });
    const result = await seedBackoffice(deps, input);

    expect(result).toMatchObject({ authUser: "existing", profile: "created" });
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toMatch(/already had a login .* no profile/);
    expect(deps.createAuthUser).not.toHaveBeenCalled();
  });

  it("warns when the existing backoffice profile is deactivated", async () => {
    const deps = fakeDeps({
      findAuthUser: vi.fn().mockResolvedValue({ id: "existing-id", invitedByApp: false }),
      ensureProfile: vi.fn().mockResolvedValue({
        created: false,
        role: "backoffice",
        isActive: false,
        invitePending: false,
      }),
    });
    const result = await seedBackoffice(deps, input);

    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toMatch(/deactivated/);
  });

  it("refuses to touch an existing user with another role", async () => {
    const deps = fakeDeps({
      findAuthUser: vi.fn().mockResolvedValue({ id: "existing-id", invitedByApp: false }),
      ensureProfile: vi.fn().mockResolvedValue({
        created: false,
        role: "technician",
        isActive: true,
        invitePending: false,
      }),
    });
    await expect(seedBackoffice(deps, input)).rejects.toThrow(/role "technician"/);
  });
});

describe("seedBackoffice as technician", () => {
  const password = "a-long-enough-password";

  it("creates the Auth user with the given password and the profile with role technician", async () => {
    const deps = fakeDeps({
      ensureProfile: vi.fn().mockResolvedValue({
        created: true,
        role: "technician",
        isActive: true,
        invitePending: false,
      }),
    });
    const onGeneratedPassword = vi.fn();
    const result = await seedBackoffice(deps, technician, { password, onGeneratedPassword });

    expect(result).toEqual({
      authUser: "created",
      profile: "created",
      passwordReset: false,
      warnings: [],
    });
    expect(deps.createAuthUser).toHaveBeenCalledWith({ ...technician, password });
    expect(deps.ensureProfile).toHaveBeenCalledWith({
      ...technician,
      id: "user-id",
      invitePending: false,
    });
    expect(onGeneratedPassword).not.toHaveBeenCalled();
  });

  it("never generates a password: without SEED_TECHNICIAN_PASSWORD nothing is touched", async () => {
    const deps = fakeDeps();
    const onGeneratedPassword = vi.fn();
    await expect(seedBackoffice(deps, technician, { onGeneratedPassword })).rejects.toThrow(
      /SEED_TECHNICIAN_PASSWORD must be set/,
    );
    expect(deps.checkDatabase).not.toHaveBeenCalled();
    expect(deps.createAuthUser).not.toHaveBeenCalled();
    expect(onGeneratedPassword).not.toHaveBeenCalled();
  });

  it("rejects a password that is too short and names the right variable", async () => {
    const deps = fakeDeps();
    await expect(seedBackoffice(deps, technician, { password: "short" })).rejects.toThrow(
      /SEED_TECHNICIAN_PASSWORD must be at least 12 characters/,
    );
    expect(deps.createAuthUser).not.toHaveBeenCalled();
  });

  it("is idempotent: an existing technician is left alone, password included", async () => {
    const deps = fakeDeps({
      findAuthUser: vi.fn().mockResolvedValue({ id: "existing-id", invitedByApp: true }),
      ensureProfile: vi.fn().mockResolvedValue({
        created: false,
        role: "technician",
        isActive: true,
        invitePending: false,
      }),
    });
    const result = await seedBackoffice(deps, technician, { password });

    expect(result).toEqual({
      authUser: "existing",
      profile: "existing",
      passwordReset: false,
      warnings: [],
    });
    expect(deps.createAuthUser).not.toHaveBeenCalled();
  });

  it("treats an own Auth user without profile as pending and refuses without --reset-password", async () => {
    const deps = fakeDeps({
      findAuthUser: vi.fn().mockResolvedValue({ id: "existing-id", invitedByApp: true }),
      ensureProfile: vi.fn().mockResolvedValue({
        created: true,
        role: "technician",
        isActive: true,
        invitePending: true,
      }),
    });
    await expect(seedBackoffice(deps, technician, { password })).rejects.toThrow(
      /no password yet[\s\S]*pending profile was created[\s\S]*--reset-password/,
    );
    expect(deps.ensureProfile).toHaveBeenCalledWith({
      ...technician,
      id: "existing-id",
      invitePending: true,
    });
    expect(deps.setAuthPassword).not.toHaveBeenCalled();
    expect(deps.completeInvite).not.toHaveBeenCalled();
  });

  it("refuses an Auth account that the application did not create, and changes nothing", async () => {
    const deps = fakeDeps({
      findAuthUser: vi.fn().mockResolvedValue({ id: "existing-id", invitedByApp: false }),
    });
    await expect(seedBackoffice(deps, technician, { password })).rejects.toThrow(
      /not created by this application/,
    );
    expect(deps.createAuthUser).not.toHaveBeenCalled();
    expect(deps.ensureProfile).not.toHaveBeenCalled();
  });

  it("refuses an existing backoffice user and leaves it alone", async () => {
    const deps = fakeDeps({
      findAuthUser: vi.fn().mockResolvedValue({ id: "existing-id", invitedByApp: true }),
      ensureProfile: vi.fn().mockResolvedValue({
        created: false,
        role: "backoffice",
        isActive: true,
        invitePending: false,
      }),
    });
    await expect(seedBackoffice(deps, technician, { password })).rejects.toThrow(
      /role "backoffice"/,
    );
  });
});

describe("seedBackoffice --reset-password", () => {
  const password = "a-long-enough-password";
  const reset = { ...technician, resetPassword: true };
  const pending = (isActive = true, created = false) =>
    vi.fn().mockResolvedValue({ created, role: "technician", isActive, invitePending: true });
  const own = vi.fn().mockResolvedValue({ id: "existing-id", invitedByApp: true });

  it("refuses an invited technician without the flag and changes nothing", async () => {
    const deps = fakeDeps({ findAuthUser: own, ensureProfile: pending() });
    await expect(seedBackoffice(deps, technician, { password })).rejects.toThrow(
      /has no password yet[\s\S]*Run again with --reset-password/,
    );
    expect(deps.setAuthPassword).not.toHaveBeenCalled();
    expect(deps.completeInvite).not.toHaveBeenCalled();
  });

  it("sets the password, ends the invitation and lifts the ban of an active invited technician", async () => {
    const deps = fakeDeps({ findAuthUser: own, ensureProfile: pending() });
    const result = await seedBackoffice(deps, reset, { password });

    expect(result).toMatchObject({
      authUser: "existing",
      profile: "existing",
      passwordReset: true,
    });
    expect(deps.setAuthPassword).toHaveBeenCalledWith("existing-id", password);
    expect(deps.completeInvite).toHaveBeenCalledWith("existing-id");
    expect(deps.createAuthUser).not.toHaveBeenCalled();
  });

  it("also completes a recovered account (own Auth user without profile)", async () => {
    const deps = fakeDeps({ findAuthUser: own, ensureProfile: pending(true, true) });
    const result = await seedBackoffice(deps, reset, { password });

    expect(result).toMatchObject({ profile: "created", passwordReset: true });
    expect(deps.setAuthPassword).toHaveBeenCalledTimes(1);
  });

  it("does not complete the invitation when setting the password fails", async () => {
    const deps = fakeDeps({
      findAuthUser: own,
      ensureProfile: pending(),
      setAuthPassword: vi.fn().mockRejectedValue(new ScriptError("Setting the password failed")),
    });
    await expect(seedBackoffice(deps, reset, { password })).rejects.toThrow(/Setting the password/);
    expect(deps.completeInvite).not.toHaveBeenCalled();
  });

  it("reports a deactivated invited technician as deactivated, also without the flag", async () => {
    const deps = fakeDeps({ findAuthUser: own, ensureProfile: pending(false) });
    const error = await seedBackoffice(deps, technician, { password }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ScriptError);
    expect((error as Error).message).toMatch(/deactivated/);
    expect((error as Error).message).not.toMatch(/Run again with --reset-password/);
    expect(deps.setAuthPassword).not.toHaveBeenCalled();
  });

  it("fails clearly when --reset-password is combined with the backoffice role", async () => {
    const deps = fakeDeps();
    await expect(
      seedBackoffice(deps, { ...input, resetPassword: true }, { password }),
    ).rejects.toThrow(/only applies to a technician/);
    expect(deps.checkDatabase).not.toHaveBeenCalled();
    expect(deps.createAuthUser).not.toHaveBeenCalled();
  });

  it("can be run again when ending the invitation failed after the password was set", async () => {
    const setAuthPassword = vi.fn().mockResolvedValue(undefined);
    const completeInvite = vi
      .fn()
      .mockRejectedValueOnce(new Error("connection lost"))
      .mockResolvedValue(undefined);
    const deps = fakeDeps({
      findAuthUser: own,
      ensureProfile: pending(),
      setAuthPassword,
      completeInvite,
    });

    await expect(seedBackoffice(deps, reset, { password })).rejects.toThrow(/connection lost/);
    expect(setAuthPassword).toHaveBeenCalledTimes(1);

    // The profile is still pending, so the second run repeats both steps and finishes.
    const result = await seedBackoffice(deps, reset, { password });
    expect(result.passwordReset).toBe(true);
    expect(setAuthPassword).toHaveBeenCalledTimes(2);
    expect(setAuthPassword).toHaveBeenLastCalledWith("existing-id", password);
    expect(completeInvite).toHaveBeenCalledTimes(2);
  });

  it("never reactivates: a deactivated invited technician is refused", async () => {
    const deps = fakeDeps({ findAuthUser: own, ensureProfile: pending(false) });
    await expect(seedBackoffice(deps, reset, { password })).rejects.toThrow(/deactivated/);
    expect(deps.setAuthPassword).not.toHaveBeenCalled();
    expect(deps.completeInvite).not.toHaveBeenCalled();
  });

  it("never overwrites the password of a technician who already chose one", async () => {
    const deps = fakeDeps({
      findAuthUser: own,
      ensureProfile: vi.fn().mockResolvedValue({
        created: false,
        role: "technician",
        isActive: true,
        invitePending: false,
      }),
    });
    await expect(seedBackoffice(deps, reset, { password })).rejects.toThrow(
      /already chosen a password/,
    );
    expect(deps.setAuthPassword).not.toHaveBeenCalled();
  });

  it("needs the password from the environment", async () => {
    const deps = fakeDeps({ findAuthUser: own, ensureProfile: pending() });
    await expect(seedBackoffice(deps, reset)).rejects.toThrow(
      /SEED_TECHNICIAN_PASSWORD must be set/,
    );
    expect(deps.checkDatabase).not.toHaveBeenCalled();
  });

  it("is ignored for a brand-new technician", async () => {
    const deps = fakeDeps({
      ensureProfile: vi.fn().mockResolvedValue({
        created: true,
        role: "technician",
        isActive: true,
        invitePending: false,
      }),
    });
    const result = await seedBackoffice(deps, reset, { password });
    expect(result).toMatchObject({ authUser: "created", passwordReset: false });
    expect(deps.setAuthPassword).not.toHaveBeenCalled();
  });
});

describe("Auth parameters", () => {
  it("creates a technician with a confirmed e-mail, the password and the app marker", () => {
    expect(buildCreateUserParams({ ...technician, password: "a-long-enough-password" })).toEqual({
      email: "jan@example.be",
      password: "a-long-enough-password",
      email_confirm: true,
      user_metadata: { full_name: "Jan Janssens" },
      app_metadata: { invited_by_app: true },
    });
  });

  it("creates a backoffice user without the marker", () => {
    const params = buildCreateUserParams({ ...input, password: "a-long-enough-password" });
    expect(params).not.toHaveProperty("app_metadata");
    expect(params).toMatchObject({ email_confirm: true });
  });

  it("sets password, confirms the e-mail and lifts the ban", () => {
    expect(buildResetPasswordParams("a-long-enough-password")).toEqual({
      password: "a-long-enough-password",
      email_confirm: true,
      ban_duration: "none",
    });
  });
});
