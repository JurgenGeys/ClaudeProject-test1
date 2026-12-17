import "server-only";

import { and, eq, gte, sql } from "drizzle-orm";

import type { Database } from "@/db/client";
import { auditEvents } from "@/db/schema";
import { LOGIN_RULES, PASSWORD_RESET_RULES, type LoginBlocks } from "@/lib/auth/attempt-rules";
import { describeError } from "@/lib/describe-error";

import type { LoginBlockRule } from "./events";
import { tryRecordAuditEvent, type AuditDb } from "./record";

/**
 * Refusals by a limit can be provoked by anybody, as often as they like. Writing every one would
 * let an attacker fill the log (and the table, for 12 months), so a refusal by a limit is written
 * **once per block** (ADR-0007: `login_blocked`; the same for a refused "wachtwoord vergeten"
 * request). The log holds no e-mail address or IP address, so the refusals of two accounts with
 * the same rule at the same moment count as one: the log shows that and when a rule struck; the
 * limiter has the details for 24 hours.
 */
type DbWithSelect = AuditDb & Pick<Database, "select">;

/**
 * The rule that blocks and until when, in the order of the limiter (`attempt-limiter.ts`): per
 * account and IP address, then per account, then per IP address. `null` when nothing blocks.
 */
export function blockingRuleOf(blocks: LoginBlocks): { rule: LoginBlockRule; until: Date } | null {
  if (blocks.accountAndIp) {
    return { rule: "account_ip", until: blocks.accountAndIp };
  }
  if (blocks.account) {
    return { rule: "account", until: blocks.account };
  }
  if (blocks.ip) {
    return { rule: "ip", until: blocks.ip };
  }
  return null;
}

/** Whether an event of this kind, outcome and rule was written since `since`. `false` on a read error. */
async function writtenSince(
  db: DbWithSelect,
  what: { action: "login_blocked" | "password_reset_requested"; rule: string | null },
  since: Date,
): Promise<boolean | "unknown"> {
  try {
    const [found] = await db
      .select({ id: auditEvents.id })
      .from(auditEvents)
      .where(
        and(
          eq(auditEvents.action, what.action),
          eq(auditEvents.outcome, "refused"),
          what.rule === null
            ? sql`${auditEvents.details} is null`
            : sql`${auditEvents.details} ->> 'rule' = ${what.rule}`,
          gte(auditEvents.occurredAt, since),
        ),
      )
      .limit(1);
    return found !== undefined;
  } catch (error) {
    console.error("Reading the audit log failed:", describeError(error));
    return "unknown";
  }
}

/**
 * Notes `login_blocked` once per block. A block lasts 15 minutes and starts at
 * `until - 15 minutes`; when an event with the same rule exists since then, this block was noted
 * already. Never throws: a failing log must not change the answer to the visitor.
 */
export async function tryRecordLoginBlocked(db: DbWithSelect, blocks: LoginBlocks): Promise<void> {
  const blocking = blockingRuleOf(blocks);
  if (!blocking) {
    return;
  }
  const blockStart = new Date(blocking.until.getTime() - LOGIN_RULES.blockMs);
  if (
    (await writtenSince(db, { action: "login_blocked", rule: blocking.rule }, blockStart)) !== false
  ) {
    return;
  }
  await tryRecordAuditEvent(db, {
    action: "login_blocked",
    outcome: "refused",
    details: { rule: blocking.rule },
  });
}

/**
 * Notes a refused request for a "wachtwoord vergeten" mail (`password_reset_requested`, `refused`)
 * once per hour per rule: the limits count per hour (`PASSWORD_RESET_RULES`). `rule` is the limit
 * that was hit, or `undefined` when it is not known. Never throws.
 */
export async function tryRecordPasswordResetRefused(
  db: DbWithSelect,
  rule: "account" | "ip" | undefined,
  now: Date = new Date(),
): Promise<void> {
  const since = new Date(now.getTime() - PASSWORD_RESET_RULES.windowMs);
  if (
    (await writtenSince(db, { action: "password_reset_requested", rule: rule ?? null }, since)) !==
    false
  ) {
    return;
  }
  await tryRecordAuditEvent(db, {
    action: "password_reset_requested",
    outcome: "refused",
    details: rule ? { rule } : {},
  });
}
