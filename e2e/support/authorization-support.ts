import type { Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { assertLocalSupabase } from "../../src/lib/supabase/local-only";
import { authAttempts } from "../../src/db/schema/auth-attempts";
import { customers } from "../../src/db/schema/customers";
import { priceItems } from "../../src/db/schema/prices";
import { profiles } from "../../src/db/schema/profiles";
import { recoverySessions } from "../../src/db/schema/recovery-sessions";
import { tasks } from "../../src/db/schema/tasks";

import type { TestUser } from "./test-users";
import {
  createCustomer,
  createTasksWithStatus,
  ensureUser,
  readProfileId,
  removeCustomersNamed,
  removeTasksOf,
  removeUser,
} from "./users";

/**
 * Data and helpers for the authorization matrix and the accessibility scan. Everything a test
 * creates is its own (unique addresses and a unique `token` in every customer name) and is
 * removed again by `removeWorld`. Like `users.ts`, every function refuses to run unless
 * Supabase is local.
 */

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. See the README (end-to-end tests need a local Supabase).`);
  }
  return value;
}

async function withDb<T>(work: (db: ReturnType<typeof drizzle>) => Promise<T>): Promise<T> {
  assertLocalSupabase(process.env);
  const client = postgres(requireEnv("DATABASE_URL"), { max: 1, prepare: false });
  try {
    return await work(drizzle(client));
  } finally {
    await client.end();
  }
}

/** `tasks.updated_at` as the version a form carries (`2026-11-25T18:44:00.123456Z`). */
export async function readTaskVersion(number: number): Promise<string> {
  return withDb(async (db) => {
    const rows = await db.execute<{ version: string }>(sql`
      select to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as version
      from tasks where number = ${number}
    `);
    if (!rows[0]) {
      throw new Error(`readTaskVersion: no task ${number}`);
    }
    return rows[0].version;
  });
}

/**
 * A technician that is invited but has not chosen a password: an Auth account made by the
 * invitation API (which sends the mail that the test reads with `waitForConfirmLinks`) and a
 * profile with `invite_pending`, as `inviteTechnician` leaves them. Remove with `removeUser`.
 */
export async function createInvitedTechnician(email: string, fullName: string): Promise<void> {
  assertLocalSupabase(process.env);
  const admin = createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("SUPABASE_SECRET_KEY"),
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const redirectTo = new URL("/auth/confirm", process.env.SITE_URL || "http://localhost:3000");
  const invited = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: redirectTo.href });
  if (invited.error || !invited.data.user) {
    throw new Error(`Inviting test user ${email} failed: ${invited.error?.message}`);
  }
  await withDb(async (db) => {
    await db.insert(profiles).values({
      id: invited.data.user!.id,
      email,
      fullName,
      role: "technician",
      isActive: true,
      invitePending: true,
    });
  });
}

/**
 * The id of the Auth session that this browser is signed in with: the `session_id` claim of the
 * access token in the session cookie (the cookie holds the session as JSON, in base64url after the
 * prefix `base64-`, and is split in numbered chunks when it is long).
 */
export async function sessionIdOf(page: Page): Promise<string> {
  const cookies = (await page.context().cookies())
    .filter((cookie) => /^sb-.+-auth-token(\.\d+)?$/.test(cookie.name))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  if (cookies.length === 0) {
    throw new Error("sessionIdOf: the browser has no session cookie");
  }
  let raw = decodeURIComponent(cookies.map((cookie) => cookie.value).join(""));
  if (raw.startsWith("base64-")) {
    raw = Buffer.from(raw.slice("base64-".length), "base64url").toString("utf8");
  }
  const { access_token: accessToken } = JSON.parse(raw) as { access_token: string };
  const claims = JSON.parse(
    Buffer.from(accessToken.split(".")[1], "base64url").toString("utf8"),
  ) as {
    session_id?: string;
  };
  if (!claims.session_id) {
    throw new Error("sessionIdOf: the access token has no session_id");
  }
  return claims.session_id;
}

/**
 * Turns the session of a signed-in user into a recovery session, as `confirmLink` does for a
 * "wachtwoord vergeten" link, with the moment it was confirmed. Only for the expired state: a
 * mail and a click for every address that the matrix opens would be too many mails for the local
 * Auth server. The row goes away with `removeUser`.
 */
export async function makeRecoverySession(
  email: string,
  sessionId: string,
  verifiedAt: Date,
): Promise<void> {
  await withDb(async (db) => {
    const [profile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.email, email.toLowerCase()));
    if (!profile) {
      throw new Error("makeRecoverySession: no profile for this e-mail address");
    }
    await db.insert(recoverySessions).values({ sessionId, userId: profile.id, verifiedAt });
  });
}

/** The tasks of one customer set, and the people, as they are in the database right now. */
export async function snapshotWorld(token: string, emails: string[]): Promise<unknown> {
  return withDb(async (db) => {
    const customerRows = await db
      .select()
      .from(customers)
      .where(sql`${customers.name} like ${token + "%"}`)
      .orderBy(customers.name);
    const taskRows = await db.execute(sql`
      select t.number, t.status, t.instructions, t.assignee_id, t.picked_up_at, t.invoiced_at,
             t.cancelled_at, t.scheduled_date, t.start_time, t.updated_at,
             (select count(*) from task_completions c where c.task_id = t.id) as completions,
             (select max(c.corrected_minutes) from task_completions c where c.task_id = t.id) as corrected
      from tasks t join customers k on k.id = t.customer_id
      where k.name like ${token + "%"} order by t.number
    `);
    // Every column of the profiles (a forged request that changes any of them must be noticed).
    const people = await db
      .select()
      .from(profiles)
      .where(inArray(profiles.email, emails))
      .orderBy(profiles.email);
    const lowerEmails = sql.join(
      emails.map((e) => sql`${e.toLowerCase()}`),
      sql`, `,
    );
    const accounts = await db.execute(sql`
      select lower(email) as email, (banned_until is not null and banned_until > now()) as banned,
             invited_at, updated_at
      from auth.users where lower(email) in (${lowerEmails}) order by 1
    `);
    const recovery = await db.execute(sql`
      select r.session_id, r.user_id, r.verified_at
      from recovery_sessions r join profiles p on p.id = r.user_id
      where lower(p.email) in (${lowerEmails}) order by r.session_id
    `);
    // The counter of the limits on signing in: lifting a block removes rows (BT-22).
    const attempts = await db
      .select({
        kind: authAttempts.kind,
        email: authAttempts.email,
        ip: authAttempts.ip,
        attemptedAt: authAttempts.attemptedAt,
      })
      .from(authAttempts)
      .where(
        inArray(
          authAttempts.email,
          emails.map((e) => e.trim().toLowerCase()),
        ),
      )
      .orderBy(authAttempts.email, authAttempts.attemptedAt, authAttempts.kind);
    const materials = await db.execute(sql`
      select i.id, i.description, i.article_code, i.is_active, i.updated_at,
             (select count(*) from price_versions v where v.price_item_id = i.id) as prices
      from price_items i where i.description like ${token + "%"} order by i.description
    `);
    return {
      materials: [...materials],
      customers: customerRows,
      tasks: [...taskRows],
      people,
      accounts: [...accounts],
      recovery: [...recovery],
      attempts,
    };
  });
}

/** Whether a profile with this id exists (for the targets of the forged technician actions). */
export async function profileExists(id: string): Promise<boolean> {
  return withDb(async (db) => {
    const found = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.id, id));
    return found.length > 0;
  });
}

/** How many tasks exist for customers whose name starts with `token`. */
export async function countTasks(token: string): Promise<number> {
  return withDb(async (db) => {
    const [row] = await db
      .select({ total: sql<number>`count(${tasks.id})::int` })
      .from(tasks)
      .innerJoin(customers, eq(customers.id, tasks.customerId))
      .where(sql`${customers.name} like ${token + "%"}`);
    return row.total;
  });
}

/** `YYYY-MM-DD` in Belgium, `offsetDays` from today. */
export function brusselsDay(offsetDays = 0): string {
  const moment = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Brussels",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(moment);
}

export type World = {
  token: string;
  office: TestUser;
  technician: TestUser;
  /** Another technician, with tasks of a customer that the first one must never see. */
  other: TestUser;
  /** An active technician without tasks (target of "uitschakelen"). */
  spare: TestUser;
  /** A switched-off technician (target of "opnieuw activeren"). */
  dormant: TestUser;
  /** An invited technician without a session (target of "uitnodiging intrekken"). */
  pending: TestUser;
  customerId: string;
  customerName: string;
  secretCustomerName: string;
  /** A material without a price (a price version could never be removed again). */
  material: { id: string; version: string };
  tasks: {
    /** Toegewezen, of `technician`. */
    assigned: number;
    /** Opgepikt, of `technician`. */
    pickedUp: number;
    /** Afgewerkt, of `technician`. */
    completed: number;
    /** Gefactureerd, of `technician`. */
    invoiced: number;
    /** Toegewezen, of `other`, customer `secretCustomerName`. */
    foreignAssigned: number;
    /** Opgepikt, of `other`. */
    foreignPickedUp: number;
  };
  /** Everybody the world made, with the e-mail addresses to remove. */
  emails: string[];
};

async function createMaterialWithoutPrice(
  description: string,
  officeEmail: string,
): Promise<World["material"]> {
  const createdBy = await readProfileId(officeEmail);
  return withDb(async (db) => {
    const [row] = await db
      .insert(priceItems)
      .values({ kind: "material", description, unit: "piece", createdBy })
      .returning({
        id: priceItems.id,
        version: sql<string>`to_char(${priceItems.updatedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      });
    return row;
  });
}

/** Makes the people, customers and tasks of one test. */
export async function createWorld(project: string, prefix: string): Promise<World> {
  const random = crypto.randomUUID().slice(0, 6);
  const stamp = `${project}-${Date.now()}-${random}`;
  const token = `Zqx${prefix}${project}${Date.now()}${random}`;
  const person = (
    label: string,
    role: TestUser["role"],
    extra: Partial<TestUser> = {},
  ): TestUser => ({
    // Lower case: the helpers look profiles up by the lower-cased address.
    email: `e2e-${prefix}-${label}-${stamp}@example.com`.toLowerCase(),
    fullName: `${label} ${random}`,
    role,
    ...extra,
  });
  const office = person("Sofie", "backoffice");
  const technician = person("Kevin", "technician");
  const other = person("Jens", "technician");
  const spare = person("Piet", "technician");
  const dormant = person("Bram", "technician", { isActive: false });
  const pending = person("Yana", "technician");

  for (const user of [office, technician, other, spare, dormant]) {
    await ensureUser(user);
  }
  await createInvitedTechnician(pending.email, pending.fullName);

  const customerName = `${token} Bakkerij`;
  const secretCustomerName = `${token} Geheim`;
  const address = {
    street: "Gasthuisstraat 23",
    postalCode: "2300",
    city: "Turnhout",
    phone: "014 41 22 87",
  };
  const customerId = await createCustomer(customerName, office.email, address);
  const secretId = await createCustomer(secretCustomerName, office.email, address);

  const [assigned, pickedUp, completed, invoiced] = await createTasksWithStatus(
    technician.email,
    office.email,
    customerId,
    [
      {
        status: "assigned",
        scheduledDate: "2031-03-10",
        startTime: "08:00",
        instructions: `Eigen ${token}`,
      },
      { status: "picked_up", scheduledDate: "2031-03-11", startTime: "08:00" },
      { status: "completed", scheduledDate: "2031-03-12", startTime: "08:00", workedMinutes: 90 },
      { status: "invoiced", scheduledDate: "2031-03-13", startTime: "08:00", workedMinutes: 60 },
    ],
  );
  const [foreignAssigned, foreignPickedUp] = await createTasksWithStatus(
    other.email,
    office.email,
    secretId,
    [
      {
        status: "assigned",
        scheduledDate: "2031-03-14",
        startTime: "08:00",
        instructions: `Geheim ${token}`,
      },
      { status: "picked_up", scheduledDate: "2031-03-15", startTime: "08:00" },
    ],
  );

  const material = await createMaterialWithoutPrice(`${token} Filter`, office.email);

  return {
    token,
    material,
    office,
    technician,
    other,
    spare,
    dormant,
    pending,
    customerId,
    customerName,
    secretCustomerName,
    tasks: { assigned, pickedUp, completed, invoiced, foreignAssigned, foreignPickedUp },
    emails: [office, technician, other, spare, dormant, pending].map((user) => user.email),
  };
}

/** Removes what `createWorld` made, tasks and customers first (profiles cannot go while tasks refer to them). */
export async function removeWorld(world: World): Promise<void> {
  await removeCustomersNamed(world.token);
  await withDb(async (db) => {
    await db.delete(priceItems).where(sql`${priceItems.description} like ${world.token + "%"}`);
  });
  for (const user of [world.technician, world.other, world.spare, world.dormant]) {
    await removeTasksOf(user.email);
  }
  for (const email of world.emails) {
    await removeUser(email);
  }
}

/** A user for the states that need their own account (disabled, invited) and nothing else. */
export function loneUser(project: string, label: string, fullName: string): TestUser {
  const random = crypto.randomUUID().slice(0, 6);
  return {
    email: `e2e-${label}-${project}-${Date.now()}-${random}@example.com`.toLowerCase(),
    fullName: `${fullName} ${random}`,
    role: "technician",
  };
}
