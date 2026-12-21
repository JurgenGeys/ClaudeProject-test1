/**
 * Creates a user without any e-mail: a Supabase Auth user plus the matching `profiles` row.
 * Two roles:
 *
 *   pnpm seed:backoffice "Sofie Peeters" sofie@example.be   (the first backoffice user; there
 *                                                            is no screen for it, design P4)
 *   pnpm seed:technician "Jan Janssens" jan@example.be      (TEST ENVIRONMENTS ONLY, for as long
 *                                                            as there is no own SMTP, so the
 *                                                            invitation mail of the app cannot work)
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and DATABASE_URL (from the environment
 * or `.env.local`). The password comes from SEED_BACKOFFICE_PASSWORD or SEED_TECHNICIAN_PASSWORD
 * (at least 12 characters). For a backoffice user, when it is not set, a password is generated
 * and printed the moment the Auth account exists (so it is never lost when a later step fails).
 * For a technician the password must be set: nothing is generated and no password is ever
 * printed. Run `pnpm db:migrate` first. Running it again is safe: an existing user or profile
 * is left alone, and nothing is overwritten (not even the password).
 *
 * One exception, only on request: a technician who was invited through the app (or whose creation
 * stopped halfway) has no password, and without SMTP the invitation mail cannot fix that. Without
 * `--reset-password` the script refuses and explains; with it (technician only) it sets the
 * password from SEED_TECHNICIAN_PASSWORD, ends the pending invitation and lifts a ban. The
 * password of a technician who already chose one is never touched, and a deactivated profile is
 * never reactivated. (If setting the password worked but ending the invitation failed, the profile
 * is still pending, so a new run with the flag sets the same password again.)
 *
 * The target is checked: for a hosted Supabase project (`https://<ref>.supabase.co`) the
 * database connection must belong to the same project, so the Auth side and the database side
 * can never point at two different environments. The host that is used is printed.
 *
 * It runs with plain Node (no Next.js), so it cannot import `server-only` modules such as
 * `src/lib/supabase/admin.ts` or `src/db/client.ts`. Database access still goes through
 * Drizzle and the shared schema (ADR-0002, rule 1).
 */
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { createClient } from "@supabase/supabase-js";
import { eq, sql } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { authUsers } from "drizzle-orm/supabase";
import postgres from "postgres";
import { z } from "zod";

import { explainDatabaseTlsError, resolveDatabaseConnection } from "../src/db/database-ssl.ts";
import { profiles, type UserRole } from "../src/db/schema/profiles.ts";
import { PASSWORD_MIN_LENGTH } from "../src/lib/validation/password-limits.ts";

/**
 * Marker in `app_metadata` of an Auth user that this application created. The app sets the same
 * one when it invites a technician (`INVITED_BY_APP_KEY` in `src/lib/technicians/auth-users.ts`,
 * which is `server-only` and so cannot be imported here).
 */
const INVITED_BY_APP_KEY = "invited_by_app";

const inputSchema = z.object({
  role: z.enum(["backoffice", "technician"]).default("backoffice"),
  fullName: z.string().trim().min(1, { error: "The name must not be empty." }),
  email: z.email({ error: "The e-mail address is not valid." }).transform((v) => v.toLowerCase()),
  /** Only for a technician who was invited through the app and has no password (see below). */
  resetPassword: z.boolean().default(false),
});

/** The environment variable that holds the password of a seeded user of this role. */
export function passwordEnvName(role: UserRole): string {
  return role === "technician" ? "SEED_TECHNICIAN_PASSWORD" : "SEED_BACKOFFICE_PASSWORD";
}

export type SeedInput = z.output<typeof inputSchema>;

/** An expected problem (bad arguments, missing setup): shown as a short message, no stack trace. */
export class ScriptError extends Error {}

const USAGE =
  'Usage: pnpm seed:backoffice "<full name>" <e-mail>\n' +
  '       pnpm seed:technician "<full name>" <e-mail> [--reset-password]';

/**
 * Exactly two positional arguments plus the options `--role=backoffice|technician` (default
 * backoffice) and `--reset-password` (technician only).
 */
export function parseArgs(args: string[]): SeedInput {
  const positional = args.filter((arg) => !arg.startsWith("--"));
  const options = args.filter((arg) => arg.startsWith("--"));
  const problems: string[] = [];
  let role: string | undefined;
  let resetPassword = false;
  for (const option of options) {
    if (option.startsWith("--role=") && role === undefined) {
      role = option.slice("--role=".length);
    } else if (option === "--reset-password") {
      resetPassword = true;
    } else {
      problems.push(`Unknown or repeated option: ${option}`);
    }
  }
  const parsed = inputSchema.safeParse({
    role,
    fullName: positional[0],
    email: positional[1],
    resetPassword,
  });
  if (parsed.success && parsed.data.resetPassword && parsed.data.role !== "technician") {
    problems.push("--reset-password only applies to a technician.");
  }
  if (positional.length !== 2 || !parsed.success || problems.length > 0) {
    const reasons = parsed.success
      ? []
      : parsed.error.issues.map((issue) =>
          issue.path[0] === "role"
            ? 'The role must be "backoffice" or "technician".'
            : issue.message,
        );
    throw new ScriptError(
      [
        USAGE,
        ...(positional.length !== 2 ? ["Expected exactly two arguments."] : []),
        ...reasons,
        ...problems,
      ].join("\n"),
    );
  }
  return parsed.data;
}

/**
 * For a hosted Supabase project the database connection must belong to the same project as the
 * URL (the user name of the pooler ends in `.<ref>`, or the host is `db.<ref>.supabase.co`).
 * Local setups and custom domains are only checked for a parsable connection string.
 */
export function assertSameTarget(supabaseUrl: string, databaseUrl: string): void {
  let database: URL;
  try {
    database = new URL(databaseUrl);
  } catch {
    throw new ScriptError(
      "DATABASE_URL is not a valid connection string. Special characters in the password " +
        "(@ # / : ? %) must be percent-encoded, or choose a password with only letters and digits.",
    );
  }
  const ref = /^([a-z0-9]+)\.supabase\.co$/.exec(new URL(supabaseUrl).hostname)?.[1];
  if (!ref) {
    return;
  }
  // Pooler: user `postgres.<ref>`. Direct connection: host `db.<ref>.supabase.co`.
  let username: string;
  try {
    username = decodeURIComponent(database.username);
  } catch {
    throw new ScriptError(
      "The user name in DATABASE_URL is not valid: it contains a % that is not part of a " +
        "percent-encoded character. Percent-encode special characters (% as %25).",
    );
  }
  const matches = username.endsWith(`.${ref}`) || database.hostname === `db.${ref}.supabase.co`;
  if (!matches) {
    throw new ScriptError(
      `NEXT_PUBLIC_SUPABASE_URL points at the project "${ref}" but DATABASE_URL belongs to another ` +
        "project. Nothing was changed.",
    );
  }
}

/** Reads the environment variables the script needs; names every missing one in one message. */
export function readEnv(
  env: Record<string, string | undefined>,
  role: UserRole = "backoffice",
): {
  supabaseUrl: string;
  secretKey: string;
  databaseUrl: string;
  password: string | undefined;
} {
  const missing = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SECRET_KEY", "DATABASE_URL"].filter(
    (name) => !env[name],
  );
  if (missing.length > 0) {
    throw new ScriptError(
      `Missing environment variable(s): ${missing.join(", ")}.\n` +
        "Copy .env.example to .env.local and fill them in (local Supabase: `supabase status -o env`).",
    );
  }
  if (!z.url().safeParse(env.NEXT_PUBLIC_SUPABASE_URL).success) {
    throw new ScriptError("NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
  }
  assertSameTarget(env.NEXT_PUBLIC_SUPABASE_URL!, env.DATABASE_URL!);
  return {
    supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL!,
    secretKey: env.SUPABASE_SECRET_KEY!,
    databaseUrl: env.DATABASE_URL!,
    password: env[passwordEnvName(role)] || undefined,
  };
}

/** What `seedBackoffice` needs from the outside world; replaced by fakes in unit tests. */
export type SeedDeps = {
  /** Throws a `ScriptError` when the database is unreachable or `profiles` does not exist. */
  checkDatabase(): Promise<void>;
  /** `invitedByApp`: the Auth account carries the app's marker in `app_metadata`. */
  findAuthUser(email: string): Promise<{ id: string; invitedByApp: boolean } | null>;
  createAuthUser(input: SeedInput & { password: string }): Promise<string>;
  /** Inserts the profile unless one exists; returns the (new or existing) profile's role and state. */
  ensureProfile(
    input: Pick<SeedInput, "fullName" | "email" | "role"> & { id: string; invitePending?: boolean },
  ): Promise<{
    created: boolean;
    role: UserRole;
    isActive: boolean;
    invitePending: boolean;
  }>;
  /** Sets the password of an existing Auth account, confirms its e-mail and lifts any ban. */
  setAuthPassword(id: string, password: string): Promise<void>;
  /** Marks the invitation of a technician as done (`invite_pending = false`). */
  completeInvite(id: string): Promise<void>;
};

export type SeedResult = {
  authUser: "created" | "existing";
  profile: "created" | "existing";
  /** True when the password of an existing invited technician was set (`--reset-password`). */
  passwordReset: boolean;
  /** Things the person running the script should look at. */
  warnings: string[];
};

export async function seedBackoffice(
  deps: SeedDeps,
  input: SeedInput,
  options: {
    password?: string;
    /**
     * Called as soon as the Auth account has been created with a generated password, before
     * anything else can fail. The caller must show it: it cannot be retrieved afterwards.
     */
    onGeneratedPassword?: (password: string) => void;
  } = {},
): Promise<SeedResult> {
  // Validate and check everything that can be checked before the Auth account is created.
  const passwordName = passwordEnvName(input.role);
  if (options.password === undefined && input.role === "technician") {
    throw new ScriptError(
      `${passwordName} must be set: a technician password is never generated or printed.`,
    );
  }
  if (options.password !== undefined && options.password.length < PASSWORD_MIN_LENGTH) {
    throw new ScriptError(`${passwordName} must be at least ${PASSWORD_MIN_LENGTH} characters.`);
  }
  if (input.resetPassword && input.role !== "technician") {
    throw new ScriptError("--reset-password only applies to a technician. Nothing was changed.");
  }
  await deps.checkDatabase();

  const warnings: string[] = [];
  const found = await deps.findAuthUser(input.email);
  let id = found?.id ?? null;
  const authUser = id ? "existing" : "created";

  // Like the app, a technician is never created on top of an Auth account that the app did not
  // create itself (for example one that somebody registered by themselves).
  if (found && input.role === "technician" && !found.invitedByApp) {
    throw new ScriptError(
      `${input.email} already has a login in Supabase Auth that was not created by this application. ` +
        "Nothing was changed.",
    );
  }

  if (!id) {
    // A generated password is only for the first backoffice user; a technician always gets the
    // password from the environment (checked above), so nothing is generated or printed.
    const generated = options.password === undefined ? randomBytes(18).toString("base64url") : null;
    id = await deps.createAuthUser({ ...input, password: options.password ?? generated! });
    if (generated) {
      options.onGeneratedPassword?.(generated);
    }
  }

  // An existing own Auth account without profile has no usable password (an invitation that the
  // app never finished, or a run of this script that stopped halfway). Its profile starts as
  // pending, the same state the app uses, and is completed by `--reset-password` below.
  const recovered = input.role === "technician" && authUser === "existing";
  const profile = await deps.ensureProfile({ ...input, id, invitePending: recovered });
  if (profile.role !== input.role) {
    throw new ScriptError(
      `${input.email} already exists with the role "${profile.role}". Nothing was changed.`,
    );
  }
  if (profile.created && authUser === "existing" && input.role === "backoffice") {
    warnings.push(
      `${input.email} already had a login in Supabase Auth but no profile. A ${input.role} profile was created: ` +
        `this person can now sign in as ${input.role}. Check that this is the right account.`,
    );
  }
  if (!profile.created && !profile.isActive) {
    warnings.push(
      `The ${input.role} profile of ${input.email} is deactivated, so this person cannot sign in. It was left as it is.`,
    );
  }

  let passwordReset = false;
  if (input.role === "technician" && authUser === "existing") {
    if (profile.invitePending) {
      // Invited through the app (or recovered above): no password yet, so the person cannot sign
      // in, and without SMTP there is no mail to fix that. Setting one is only done on request.
      // A deactivated profile is reported first: --reset-password would not help until it is
      // reactivated in the app.
      if (!profile.isActive) {
        throw new ScriptError(
          `The technician profile of ${input.email} is deactivated. Reactivate it in the app first; ` +
            "nothing was changed.",
        );
      }
      if (!input.resetPassword) {
        throw new ScriptError(
          `${input.email} was invited (through the app or an earlier run) and has no password yet, so ` +
            "this person cannot sign in" +
            (profile.created ? " (a pending profile was created)" : "") +
            ". Nothing else was changed. Run again with --reset-password (workflow: reset_password) " +
            `to set the password from ${passwordEnvName("technician")}.`,
        );
      }
      // Password first: when completing the invitation fails, the profile stays pending and a
      // new run with --reset-password simply repeats this.
      await deps.setAuthPassword(id, options.password!);
      await deps.completeInvite(id);
      passwordReset = true;
    } else if (input.resetPassword) {
      throw new ScriptError(
        `${input.email} has already chosen a password. It is never overwritten by this script. ` +
          "Nothing was changed.",
      );
    }
  }

  return { authUser, profile: profile.created ? "created" : "existing", passwordReset, warnings };
}

// Only what the deps use, so a Drizzle transaction fits as well (database tests).
type Db = Pick<PostgresJsDatabase<{ profiles: typeof profiles }>, "select" | "insert" | "update">;

/** The database side of the seed script, on Drizzle. Exported so a database test can cover it. */
export function createDatabaseDeps(db: Db): Omit<SeedDeps, "createAuthUser" | "setAuthPassword"> {
  return {
    async checkDatabase() {
      try {
        await db.select({ id: profiles.id }).from(profiles).limit(1);
      } catch (error) {
        const cause =
          (error as { cause?: { code?: string } }).cause ?? (error as { code?: string });
        if (cause.code === "42P01") {
          throw new ScriptError(
            'The table "profiles" does not exist. Run `pnpm db:migrate` first.',
          );
        }
        const tlsHint = explainDatabaseTlsError(error);
        throw new ScriptError(
          `The database is not reachable (check DATABASE_URL, and that Supabase is running): ${
            (cause as Error).message ?? "unknown error"
          }${tlsHint ? `\n${tlsHint}` : ""}`,
        );
      }
    },
    async findAuthUser(email) {
      const rows = await db
        .select({
          id: authUsers.id,
          invitedByApp: sql<boolean>`coalesce(raw_app_meta_data ->> 'invited_by_app' = 'true', false)`,
        })
        .from(authUsers)
        .where(sql`lower(${authUsers.email}) = ${email.toLowerCase()}`)
        .limit(1);
      return rows[0] ?? null;
    },
    async ensureProfile({ id, email, fullName, role, invitePending = false }) {
      const inserted = await db
        .insert(profiles)
        // Active; pending only for a recovered account that has no password yet.
        .values({ id, email, fullName, role, isActive: true, invitePending })
        .onConflictDoNothing({ target: profiles.id })
        .returning({
          role: profiles.role,
          isActive: profiles.isActive,
          invitePending: profiles.invitePending,
        });
      if (inserted[0]) {
        return { created: true, ...inserted[0] };
      }
      const existing = await db
        .select({
          role: profiles.role,
          isActive: profiles.isActive,
          invitePending: profiles.invitePending,
        })
        .from(profiles)
        .where(eq(profiles.id, id))
        .limit(1);
      if (!existing[0]) {
        throw new ScriptError(
          `Could not create a profile for ${email}: another profile already uses this e-mail address.`,
        );
      }
      return { created: false, ...existing[0] };
    },
    async completeInvite(id) {
      await db
        .update(profiles)
        .set({ invitePending: false, inviteVerifiedAt: null })
        .where(eq(profiles.id, id));
    },
  };
}

/** The parameters of `auth.admin.createUser`: confirmed e-mail (no mail) and, for a technician, the app's marker. */
export function buildCreateUserParams({
  email,
  fullName,
  password,
  role,
}: Pick<SeedInput, "email" | "fullName" | "role"> & { password: string }) {
  return {
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    // Same marker as the app sets on invited technicians.
    ...(role === "technician" ? { app_metadata: { [INVITED_BY_APP_KEY]: true } } : {}),
  };
}

/** The parameters of `auth.admin.updateUserById` that give an invited technician a working login. */
export function buildResetPasswordParams(password: string) {
  return { password, email_confirm: true, ban_duration: "none" };
}

async function main(): Promise<void> {
  if (existsSync(".env.local")) {
    process.loadEnvFile(".env.local");
  }

  const input = parseArgs(process.argv.slice(2));
  const env = readEnv(process.env, input.role);
  console.log(`Target: ${new URL(env.supabaseUrl).host}. Role: ${input.role}.`);

  const supabase = createClient(env.supabaseUrl, env.secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  // TLS with full certificate verification is enforced for every non-local database (ADR-0006);
  // throws when the URL disables it.
  const connection = resolveDatabaseConnection(env.databaseUrl);
  const client = postgres(connection.url, {
    max: 1,
    prepare: false,
    ...(connection.ssl ? { ssl: connection.ssl } : {}),
  });
  const db = drizzle(client, { schema: { profiles } });

  try {
    const result = await seedBackoffice(
      {
        ...createDatabaseDeps(db),
        async createAuthUser(params) {
          const { data, error } = await supabase.auth.admin.createUser(
            buildCreateUserParams(params),
          );
          if (error || !data.user) {
            throw new ScriptError(
              `Creating the Auth user failed: ${error?.message ?? "no user returned"}`,
            );
          }
          return data.user.id;
        },
        async setAuthPassword(id, password) {
          const { error } = await supabase.auth.admin.updateUserById(
            id,
            buildResetPasswordParams(password),
          );
          if (error) {
            throw new ScriptError(`Setting the password failed: ${error.message}`);
          }
        },
      },
      input,
      {
        password: env.password,
        onGeneratedPassword(password) {
          console.log(
            `Auth account created. Generated password (shown once, change it after signing in): ${password}`,
          );
        },
      },
    );

    console.log(`Auth user: ${result.authUser}. Profile: ${result.profile}.`);
    if (result.passwordReset) {
      console.log(
        `The password of ${input.email} was set from the environment; the account is ready.`,
      );
    } else if (result.authUser === "existing" && result.profile === "existing") {
      console.log(`${input.email} already exists. Nothing was changed (the password neither).`);
    }
    for (const warning of result.warnings) {
      console.warn(`WARNING: ${warning}`);
    }
  } finally {
    await client.end();
  }
}

// Only run when started directly (`node scripts/seed-backoffice.mts`), not when imported by tests.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
