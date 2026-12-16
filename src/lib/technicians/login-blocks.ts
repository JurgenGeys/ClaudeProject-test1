import "server-only";

import { and, asc, eq, inArray } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";

import { getDb, type Database } from "@/db/client";
import { profiles } from "@/db/schema";
import { getLoginBlocks } from "@/lib/auth/attempt-limiter";
import { normalizeAttemptEmail } from "@/lib/auth/attempt-rules";
import { requireRole } from "@/lib/auth/session";

/**
 * Blocks on signing in, as the backoffice sees them in B7 (ADR-0005, BT-22). The decisions
 * (thresholds, windows, "until when") are made by `getLoginBlocks` in `attempt-limiter.ts`, the
 * same function the sign-in uses; nothing here counts attempts itself.
 *
 * An account has up to two addresses: the one of its profile and the one in Supabase Auth, which
 * can differ (issue #141, see BT-07c). Signing in uses the address that was typed, so a block can
 * sit on either. Both are looked at when showing and when lifting.
 */

/** An account of the application: the id of its profile and the address in `profiles`. */
export type AccountRef = { id: string; email: string };

/**
 * The address in Supabase Auth per account id, read from `auth.users` through Drizzle like
 * `findAuthUserByEmail`. Accounts without an Auth user are left out.
 */
export async function readAuthEmails(
  db: Pick<Database, "select">,
  ids: readonly string[],
): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  if (ids.length === 0) {
    return found;
  }
  const rows = await db
    .select({ id: authUsers.id, email: authUsers.email })
    .from(authUsers)
    .where(inArray(authUsers.id, [...ids]));
  for (const row of rows) {
    if (row.email) {
      found.set(row.id, row.email);
    }
  }
  return found;
}

/** Both addresses of an account (profile first), without doubles once normalised. */
export function accountEmails(profileEmail: string, authEmail: string | undefined): string[] {
  const emails = [profileEmail];
  if (authEmail && normalizeAttemptEmail(authEmail) !== normalizeAttemptEmail(profileEmail)) {
    emails.push(authEmail);
  }
  return emails;
}

/**
 * Until when each of these accounts is blocked from signing in, keyed by account id. Only
 * blocked accounts are in the map. When the two addresses of an account are both blocked, the
 * later end wins. Gives nothing but the end of the block: no IP addresses, rows or numbers.
 * Pure over its inputs apart from the two reads, so it can be tested with a database but no role.
 */
export async function queryLoginBlocks(
  db: Pick<Database, "select">,
  accounts: readonly AccountRef[],
  now: Date = new Date(),
): Promise<Map<string, Date>> {
  const authEmails = await readAuthEmails(
    db,
    accounts.map((account) => account.id),
  );
  const perAccount = new Map(
    accounts.map((account) => [
      account.id,
      accountEmails(account.email, authEmails.get(account.id)),
    ]),
  );
  const blocks = await getLoginBlocks([...new Set([...perAccount.values()].flat())], now);

  const result = new Map<string, Date>();
  for (const [id, emails] of perAccount) {
    const ends = emails.flatMap((email) => blocks.get(email) ?? []);
    if (ends.length > 0) {
      result.set(id, new Date(Math.max(...ends.map((end) => end.getTime()))));
    }
  }
  return result;
}

/**
 * The blocks for B7. Checks the role itself, like every read function (design chapter 6): it
 * says who cannot sign in. Throws an `AuthError` for anyone else.
 */
export async function listLoginBlocks(
  accounts: readonly AccountRef[],
  now: Date = new Date(),
): Promise<Map<string, Date>> {
  await requireRole("backoffice");
  return queryLoginBlocks(getDb(), accounts, now);
}

/** A colleague of the office, as the block "Kantoor" of B7 shows them (design B7, K9). */
export type OfficeUserRow = { id: string; fullName: string; email: string };

/**
 * The backoffice users that can sign in (active, password chosen), by name, for the read-only
 * block "Kantoor". Exported for the database test.
 */
export async function queryOfficeUsers(db: Pick<Database, "select">): Promise<OfficeUserRow[]> {
  const rows = await db
    .select({ id: profiles.id, fullName: profiles.fullName, email: profiles.email })
    .from(profiles)
    .where(
      and(
        eq(profiles.role, "backoffice"),
        eq(profiles.isActive, true),
        eq(profiles.invitePending, false),
      ),
    )
    .orderBy(asc(profiles.id));
  return rows.sort((a, b) =>
    a.fullName.localeCompare(b.fullName, "nl-BE", { sensitivity: "base" }),
  );
}

/** The colleagues of the office for B7. Backoffice only, like every read function. */
export async function listOfficeUsers(): Promise<OfficeUserRow[]> {
  await requireRole("backoffice");
  return queryOfficeUsers(getDb());
}
