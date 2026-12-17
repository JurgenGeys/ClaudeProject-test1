import "server-only";

import { and, eq, gt, inArray, isNull, lt, ne, or } from "drizzle-orm";
import { headers } from "next/headers";

import { getDb, type Database } from "@/db/client";
import { authAttempts } from "@/db/schema";

import type { AuthAttemptKind } from "./attempt-kinds";
import {
  LOGIN_RULES,
  PASSWORD_RESET_RULES,
  RETENTION_MS,
  accountBlockedUntil,
  clientIpFromHeader,
  isLoginBlocked,
  passwordResetLimitHit,
  loginBlocksFor,
  normalizeAttemptEmail,
  roundUpToMinute,
  type AttemptRow,
  type LoginBlocks,
} from "./attempt-rules";

/**
 * Limits on signing in and on "wachtwoord vergeten" (ADR-0005, issue #106): a counter in the
 * table `auth_attempts`, per account and IP address. The decisions live in `attempt-rules.ts`;
 * this file only reads and writes the rows.
 *
 * The order is the one of the ADR: first the attempt is written down, then the counter is read,
 * and only then does the caller go to Supabase. Two requests at the same moment therefore cannot
 * both slip under the limit: each sees the row of the other and, when in doubt, refuses (safe
 * side). A refused attempt removes its own row again, because attempts during a block are not
 * counted (otherwise an attacker keeps a block alive for ever and the table grows).
 *
 * Nothing here logs an e-mail address, an IP address or a password: only the kind of event and
 * which rule applied (ADR-0005, "Wat er gelogd wordt").
 */

/** The longest look-back that matters for signing in: the window plus the block that follows. */
const LOGIN_LOOK_BACK_MS = LOGIN_RULES.windowMs + LOGIN_RULES.blockMs;

type Db = ReturnType<typeof getDb>;

function logEvent(
  level: "info" | "warn",
  event: string,
  details: Record<string, string> = {},
): void {
  console[level]("Auth attempt limiter:", JSON.stringify({ event, ...details }));
}

/** The IP address of the visitor for the counter (see `clientIpFromHeader`). */
export async function getClientIp(): Promise<string> {
  const requestHeaders = await headers();
  return clientIpFromHeader(requestHeaders.get("x-forwarded-for"), process.env);
}

/** Removes the rows older than 24 hours. A cheap `DELETE` on the index of `attempted_at`. */
async function deleteExpiredAttempts(db: Db, now: Date): Promise<void> {
  await db
    .delete(authAttempts)
    .where(lt(authAttempts.attemptedAt, new Date(now.getTime() - RETENTION_MS)));
}

async function writeDown(
  db: Db,
  kind: AuthAttemptKind,
  who: { email: string; ip: string },
  now: Date,
): Promise<string> {
  const [row] = await db
    .insert(authAttempts)
    .values({ kind, email: who.email, ip: who.ip, attemptedAt: now })
    .returning({ id: authAttempts.id });
  if (!row) {
    throw new Error("Writing down an attempt returned no row.");
  }
  return row.id;
}

async function removeRow(db: Db, id: string): Promise<void> {
  await db.delete(authAttempts).where(eq(authAttempts.id, id));
}

// --- Signing in ------------------------------------------------------------------------------

/** A sign-in attempt that was let through. Its row counts as a failure until the caller says otherwise. */
export type LoginAttempt = { id: string; email: string; ip: string };

export type BeginLoginResult =
  { allowed: true; attempt: LoginAttempt } | { allowed: false; blocks: LoginBlocks };

/**
 * Step 1 of a sign-in: writes the attempt down and decides whether it may go on. `email` must be
 * the normalised address (`normalizeAttemptEmail`). Not allowed when an earlier attempt already
 * started a block for this account and IP, for this account, or for this IP: Supabase must then
 * not be called at all, not even for the right password.
 *
 * An allowed attempt stays in the table as a failed attempt. The caller ends it with
 * `clearLoginAttempts` (signed in), `releaseLoginAttempt` (not the visitor's fault: a technical
 * problem) or by doing nothing (a wrong password, or an account that may not be used).
 */
export async function beginLoginAttempt(
  email: string,
  ip: string,
  now: Date = new Date(),
): Promise<BeginLoginResult> {
  const db = getDb();
  await deleteExpiredAttempts(db, now);
  const id = await writeDown(db, "login", { email, ip }, now);

  // The failed attempts of this account and of this IP address, without the one just written.
  const rows: AttemptRow[] = await db
    .select({
      email: authAttempts.email,
      ip: authAttempts.ip,
      attemptedAt: authAttempts.attemptedAt,
      clearedAt: authAttempts.clearedAt,
    })
    .from(authAttempts)
    .where(
      and(
        eq(authAttempts.kind, "login"),
        ne(authAttempts.id, id),
        gt(authAttempts.attemptedAt, new Date(now.getTime() - LOGIN_LOOK_BACK_MS)),
        or(eq(authAttempts.email, email), eq(authAttempts.ip, ip)),
      ),
    );

  const blocks = loginBlocksFor(rows, { email, ip }, now);
  if (isLoginBlocked(blocks)) {
    await removeRow(db, id);
    const rule = blocks.accountAndIp ? "account_and_ip" : blocks.account ? "account" : "ip";
    logEvent("warn", "login_blocked", { rule });
    return { allowed: false, blocks };
  }
  return { allowed: true, attempt: { id, email, ip } };
}

/** The visitor signed in: the failed attempts of this account from this IP address are forgotten. */
export async function clearLoginAttempts(attempt: LoginAttempt): Promise<void> {
  await getDb()
    .delete(authAttempts)
    .where(
      and(
        eq(authAttempts.kind, "login"),
        eq(authAttempts.email, attempt.email),
        eq(authAttempts.ip, attempt.ip),
      ),
    );
}

/**
 * The attempt did not say anything about the password (Supabase could not be reached, or its own
 * limit applied): it must not count as a failed attempt.
 */
export async function releaseLoginAttempt(attempt: LoginAttempt): Promise<void> {
  await removeRow(getDb(), attempt.id);
}

/** The password was wrong (or the account may not be used). The row stays; only the event is logged. */
export function noteFailedLogin(): void {
  logEvent("info", "login_failed");
}

/**
 * The failed sign-in attempts of one account are lifted, from every IP address: the rows get a
 * `cleared_at` and from then on no longer count for the rules per account, so the account can
 * sign in again. Used when a new password was chosen after a "wachtwoord vergeten" link (decision
 * K12) and when the backoffice lifts a block (BT-22).
 *
 * The rows are marked, not removed (issue #144): they still count for the rule per IP address,
 * because that block is not about this account and cannot be lifted per account (decision K11).
 * Removing them would end the block of an IP address as soon as an account that took part in it
 * was lifted. The rows per IP address that belong to other accounts stay as they are, and so do
 * the requests for a mail (`password_reset`). The marked rows are removed with the others after
 * 24 hours.
 *
 * An account can have two addresses: the one of its profile and the one in Supabase Auth, which
 * can differ (issue #141). The caller passes both; each is normalised like at the sign-in, and
 * anything that is not an e-mail address (or missing) is skipped.
 */
export async function clearFailedLoginsOfAccount(
  emails: string | readonly (string | null | undefined)[],
  /** The database or a transaction; `unblockLogin` passes its transaction, so the event is part of it. */
  db: Pick<Database, "update"> = getDb(),
): Promise<void> {
  const keys = new Set<string>();
  for (const email of typeof emails === "string" ? [emails] : emails) {
    const normalized = email ? normalizeAttemptEmail(email) : null;
    if (normalized) {
      keys.add(normalized);
    }
  }
  if (keys.size === 0) {
    return;
  }
  await db
    .update(authAttempts)
    .set({ clearedAt: new Date() })
    .where(
      and(
        eq(authAttempts.kind, "login"),
        inArray(authAttempts.email, [...keys]),
        isNull(authAttempts.clearedAt),
      ),
    );
}

/**
 * Until when is signing in blocked for each of these accounts (for the screen of the
 * backoffice, BT-22)? The answer comes from the same rules that decide at the sign-in, never from
 * a calculation of its own. Only accounts that are blocked are in the map, keyed by the address as
 * it was passed in. The end is rounded up to the minute. Only blocks that concern the account
 * count (per account, and per account and IP); the block per IP is not about an account and
 * cannot be lifted per account (decision K11). Gives no IP addresses, rows or numbers.
 */
export async function getLoginBlocks(
  emails: readonly string[],
  now: Date = new Date(),
): Promise<Map<string, Date>> {
  const keys = new Map<string, string>();
  for (const email of emails) {
    const normalized = normalizeAttemptEmail(email);
    if (normalized) {
      keys.set(email, normalized);
    }
  }
  const blocked = new Map<string, Date>();
  if (keys.size === 0) {
    return blocked;
  }
  const rows: AttemptRow[] = await getDb()
    .select({
      email: authAttempts.email,
      ip: authAttempts.ip,
      attemptedAt: authAttempts.attemptedAt,
      clearedAt: authAttempts.clearedAt,
    })
    .from(authAttempts)
    .where(
      and(
        eq(authAttempts.kind, "login"),
        inArray(authAttempts.email, [...new Set(keys.values())]),
        gt(authAttempts.attemptedAt, new Date(now.getTime() - LOGIN_LOOK_BACK_MS)),
      ),
    );
  for (const [email, normalized] of keys) {
    const until = accountBlockedUntil(rows, normalized, now);
    if (until) {
      blocked.set(email, roundUpToMinute(until));
    }
  }
  return blocked;
}

// --- Wachtwoord vergeten -----------------------------------------------------------------------

/**
 * Writes down a request for a "wachtwoord vergeten" mail and says whether a mail may be asked for
 * (at most 3 per hour per address and 10 per hour per IP address). A request over the limit is not
 * counted, and the caller asks for no mail and still gives the usual answer: the screen never
 * shows a block (it would tell that the address exists). Also counts addresses that do not exist.
 * `email` must be the normalised address.
 */
export async function reservePasswordResetRequest(
  email: string,
  ip: string,
  now: Date = new Date(),
): Promise<{
  allowed: boolean;
  /** The limit that was hit, when not allowed (for the audit log). */ rule?: "account" | "ip";
}> {
  const db = getDb();
  await deleteExpiredAttempts(db, now);
  const id = await writeDown(db, "password_reset", { email, ip }, now);

  const rows: AttemptRow[] = await db
    .select({
      email: authAttempts.email,
      ip: authAttempts.ip,
      attemptedAt: authAttempts.attemptedAt,
    })
    .from(authAttempts)
    .where(
      and(
        eq(authAttempts.kind, "password_reset"),
        ne(authAttempts.id, id),
        gt(authAttempts.attemptedAt, new Date(now.getTime() - PASSWORD_RESET_RULES.windowMs)),
        or(eq(authAttempts.email, email), eq(authAttempts.ip, ip)),
      ),
    );

  const rule = passwordResetLimitHit(rows, { email, ip });
  if (rule) {
    await removeRow(db, id);
    logEvent("warn", "password_reset_limited");
    return { allowed: false, rule };
  }
  return { allowed: true };
}
