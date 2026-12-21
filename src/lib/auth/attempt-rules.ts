import { isIP } from "node:net";

import { z } from "@/lib/zod";

/**
 * The rules of ADR-0005 as pure functions: no database, no clock of their own (the caller passes
 * `now`), so every threshold and window can be tested exactly. `attempt-limiter.ts` applies
 * them to the rows of `auth_attempts`.
 */

const MINUTE = 60_000;

/** Signing in (ADR-0005, decision 4). Failed attempts inside `windowMs` are counted. */
export const LOGIN_RULES = {
  windowMs: 15 * MINUTE,
  /** From the failed attempt that reached a threshold, no attempt is allowed for this long. */
  blockMs: 15 * MINUTE,
  perAccountAndIp: 5,
  perAccount: 20,
  perIp: 30,
} as const;

/** "Wachtwoord vergeten" (ADR-0005, decision 11): allowed requests per hour. */
export const PASSWORD_RESET_RULES = {
  windowMs: 60 * MINUTE,
  perAccount: 3,
  perIp: 10,
} as const;

/** Rows older than this are removed on every attempt (ADR-0005, "GDPR-overweging"). */
export const RETENTION_MS = 24 * 60 * MINUTE;

/** The bucket for a request without a usable IP address, and for every request outside Vercel. */
export const UNKNOWN_IP = "unknown";

/**
 * A row of `auth_attempts` as far as the rules need it. `clearedAt` is set when the failed
 * attempts of the account were lifted: such a row no longer counts for the rules per account, but
 * still counts for the rule per IP address (decision K11, issue #144).
 */
export type AttemptRow = { email: string; ip: string; attemptedAt: Date; clearedAt?: Date | null };

/** The rows that still count for the rules per account (not lifted). */
const notCleared = (rows: readonly AttemptRow[]): AttemptRow[] =>
  rows.filter((row) => !row.clearedAt);

// --- E-mail address -------------------------------------------------------------------------

const attemptEmailSchema = z.string().trim().toLowerCase().max(320).pipe(z.email());

/**
 * The key of an account in the counter: trimmed and lower-cased (`Jan@Voorbeeld.be ` and
 * `jan@voorbeeld.be` count together). `null` for something that is not an e-mail address: such
 * input is never stored (ADR-0005: only validated addresses, with a length limit).
 */
export function normalizeAttemptEmail(input: string): string | null {
  const parsed = attemptEmailSchema.safeParse(input);
  return parsed.success ? parsed.data : null;
}

// --- IP address -----------------------------------------------------------------------------

/**
 * The eight 16-bit groups of an IPv6 address (lower-case hex, no leading zeros), with `::`
 * expanded. An embedded IPv4 part (`::ffff:1.2.3.4`) becomes its two groups. Only called with an
 * address that `isIP` accepted.
 */
function ipv6Groups(address: string): string[] {
  const [head = "", tail] = address.split("::");
  const split = (part: string | undefined) =>
    part === undefined || part === "" ? [] : part.split(":");
  const widen = (groups: string[]) =>
    groups.flatMap((group) => {
      if (!group.includes(".")) {
        return [group];
      }
      const [a = 0, b = 0, c = 0, d = 0] = group.split(".").map(Number);
      return [((a << 8) | b).toString(16), ((c << 8) | d).toString(16)];
    });
  const head8 = widen(split(head));
  const tail8 = widen(split(tail));
  const missing = tail === undefined ? 0 : 8 - head8.length - tail8.length;
  const groups = [...head8, ...Array<string>(Math.max(missing, 0)).fill("0"), ...tail8];
  return groups.map((group) => (Number.parseInt(group, 16) || 0).toString(16));
}

/**
 * The IPv6 `/64` prefix of an address in `2001:db8:0:1::/64` form. Reduced to the prefix because
 * one customer has a whole `/64` (billions of addresses); counting single addresses would let an
 * attacker start every attempt from a new one.
 */
function ipv6Prefix(groups: readonly string[]): string {
  return `${groups.slice(0, 4).join(":")}::/64`;
}

/**
 * The IPv4 address inside an IPv4-mapped IPv6 address (`::ffff:1.2.3.4`, and the same in hex form
 * `::ffff:102:304`), or `null` for any other address.
 */
function mappedIpv4(groups: readonly string[]): string | null {
  const isMapped = groups.slice(0, 5).every((group) => group === "0") && groups[5] === "ffff";
  if (!isMapped) {
    return null;
  }
  const high = Number.parseInt(groups[6] ?? "0", 16);
  const low = Number.parseInt(groups[7] ?? "0", 16);
  return [high >> 8, high & 0xff, low >> 8, low & 0xff].join(".");
}

/**
 * Turns one address from `x-forwarded-for` into the key of the counter: an IPv4 address as it
 * is, an IPv6 address as its `/64` prefix, an IPv4 address inside IPv6 (`::ffff:1.2.3.4`) as
 * that IPv4 address. Anything else is not trusted and gives `UNKNOWN_IP`.
 */
export function normalizeIp(candidate: string | null | undefined): string {
  if (!candidate) {
    return UNKNOWN_IP;
  }
  // A zone (`fe80::1%eth0`) and surrounding spaces or brackets are not part of the address.
  const address =
    candidate
      .trim()
      .replace(/^\[|\]$/g, "")
      .split("%")[0] ?? "";
  const version = isIP(address);
  if (version === 4) {
    return address;
  }
  if (version === 6) {
    const groups = ipv6Groups(address.toLowerCase());
    return mappedIpv4(groups) ?? ipv6Prefix(groups);
  }
  return UNKNOWN_IP;
}

/**
 * The IP address of the visitor, from the `x-forwarded-for` header.
 *
 * Only on Vercel (the `VERCEL` variable is set), which overwrites that header and passes no
 * address that a visitor sent (ADR-0005, "IP bepalen op Vercel"). Anywhere else (local, CI, a
 * server behind another proxy) a visitor could write any address in the header and so start every
 * attempt with a fresh counter, so the header is ignored and everybody shares one bucket. Only the
 * first address of the list is used. Beware: `vercel env pull` writes `VERCEL=1` into `.env.local`,
 * which makes this trust the header on a local machine too (see the README, "Aanmeldpogingen beperken").
 */
export function clientIpFromHeader(
  forwardedFor: string | null | undefined,
  env: Readonly<Record<string, string | undefined>>,
): string {
  if (!env.VERCEL) {
    return UNKNOWN_IP;
  }
  return normalizeIp(forwardedFor?.split(",")[0]);
}

// --- Blocks ---------------------------------------------------------------------------------

/**
 * Until when is a key blocked, given the moments of its failed attempts? `null` when it is not
 * blocked at `now`.
 *
 * The rule (ADR-0005, decision 4 and V-A3): an attempt that is the `threshold`-th failure inside
 * the last `windowMs` (itself included) starts a block of `blockMs`, counted from that attempt.
 * When several attempts qualify, the latest one decides. There is no "wait until the oldest
 * attempt leaves the window": once the block is over, the old attempts are older than the window
 * anyway, so the key starts again from zero.
 */
export function blockedUntil(
  attemptTimes: readonly Date[],
  threshold: number,
  now: Date,
  windowMs: number = LOGIN_RULES.windowMs,
  blockMs: number = LOGIN_RULES.blockMs,
): Date | null {
  const times = attemptTimes.map((time) => time.getTime()).sort((a, b) => a - b);
  let latestEnd: number | null = null;
  let oldest = 0;
  for (let index = 0; index < times.length; index++) {
    const time = times[index]!;
    // Attempts at or before `time - windowMs` are outside the window that ends at `time`.
    while (times[oldest]! <= time - windowMs) {
      oldest++;
    }
    if (index - oldest + 1 >= threshold) {
      latestEnd = time + blockMs;
    }
  }
  return latestEnd !== null && latestEnd > now.getTime() ? new Date(latestEnd) : null;
}

/** What blocks a sign-in attempt of `email` from `ip` at `now`: one end per rule (or `null`). */
export type LoginBlocks = {
  accountAndIp: Date | null;
  account: Date | null;
  ip: Date | null;
};

/**
 * Applies the three rules of `LOGIN_RULES` to the failed attempts in `rows`. The rules per account
 * skip lifted rows (`clearedAt`); the rule per IP address counts every row.
 */
export function loginBlocksFor(
  rows: readonly AttemptRow[],
  who: { email: string; ip: string },
  now: Date,
): LoginBlocks {
  const forAccount = notCleared(rows).filter((row) => row.email === who.email);
  return {
    accountAndIp: blockedUntil(
      forAccount.filter((row) => row.ip === who.ip).map((row) => row.attemptedAt),
      LOGIN_RULES.perAccountAndIp,
      now,
    ),
    account: blockedUntil(
      forAccount.map((row) => row.attemptedAt),
      LOGIN_RULES.perAccount,
      now,
    ),
    ip: blockedUntil(
      rows.filter((row) => row.ip === who.ip).map((row) => row.attemptedAt),
      LOGIN_RULES.perIp,
      now,
    ),
  };
}

/** True when any of the three rules blocks the attempt. */
export function isLoginBlocked(blocks: LoginBlocks): boolean {
  return blocks.accountAndIp !== null || blocks.account !== null || blocks.ip !== null;
}

/**
 * The end of the blocks that concern the account itself, from any IP address: the rule per
 * account, and the rule per account and IP for every IP address that has failed attempts. The
 * later end wins. `null` when the account is not blocked. Lifted rows do not count. The rule per
 * IP is left out on purpose: it is not about the account and cannot be lifted per account
 * (decision K11).
 */
export function accountBlockedUntil(
  rows: readonly AttemptRow[],
  email: string,
  now: Date,
): Date | null {
  const forAccount = notCleared(rows).filter((row) => row.email === email);
  const ends: Date[] = [];
  const perAccount = blockedUntil(
    forAccount.map((row) => row.attemptedAt),
    LOGIN_RULES.perAccount,
    now,
  );
  if (perAccount) {
    ends.push(perAccount);
  }
  for (const ip of new Set(forAccount.map((row) => row.ip))) {
    const perAccountAndIp = blockedUntil(
      forAccount.filter((row) => row.ip === ip).map((row) => row.attemptedAt),
      LOGIN_RULES.perAccountAndIp,
      now,
    );
    if (perAccountAndIp) {
      ends.push(perAccountAndIp);
    }
  }
  return ends.length > 0 ? new Date(Math.max(...ends.map((end) => end.getTime()))) : null;
}

/** Rounds up to a whole minute, so nobody tries a moment too early when a time is shown. */
export function roundUpToMinute(date: Date): Date {
  return new Date(Math.ceil(date.getTime() / MINUTE) * MINUTE);
}

/**
 * Which limit is a request for a "wachtwoord vergeten" mail over, if any? `rows` are the earlier
 * allowed requests inside the last hour (not the request itself). Over the limit means: this
 * request would be the 4th for the address (`account`), or the 11th for the IP address (`ip`). The
 * address is named first when both apply. `null` when the request is allowed.
 */
export function passwordResetLimitHit(
  rows: readonly AttemptRow[],
  who: { email: string; ip: string },
): "account" | "ip" | null {
  const perAccount = rows.filter((row) => row.email === who.email).length;
  const perIp = rows.filter((row) => row.ip === who.ip).length;
  if (perAccount >= PASSWORD_RESET_RULES.perAccount) {
    return "account";
  }
  return perIp >= PASSWORD_RESET_RULES.perIp ? "ip" : null;
}

/** Is a request for a "wachtwoord vergeten" mail over the limit? See `passwordResetLimitHit`. */
export function isPasswordResetOverLimit(
  rows: readonly AttemptRow[],
  who: { email: string; ip: string },
): boolean {
  return passwordResetLimitHit(rows, who) !== null;
}
