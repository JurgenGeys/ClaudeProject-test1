import "server-only";

import { and, eq, gte, sql } from "drizzle-orm";

import type { Database } from "@/db/client";
import { auditEvents } from "@/db/schema";
import { LOGIN_RULES, type LoginBlocks } from "@/lib/auth/attempt-rules";
import { describeError } from "@/lib/describe-error";

import type { LoginBlockRule } from "./events";
import { tryRecordAuditEvent, type AuditDb } from "./record";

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

/**
 * Notes `login_blocked` **once per block** (ADR-0007): a block lasts 15 minutes and every attempt
 * in it is refused, but only the first refusal is written, otherwise an attacker would fill the
 * log. A block started at `until - 15 minutes`; when an event with the same rule exists since
 * then, this block was noted already. The log holds no e-mail address or IP address, so two
 * blocks of the same rule that overlap (two accounts at the same moment) count as one: the log
 * shows that and when a rule struck, the limiter has the details for 24 hours.
 *
 * Never throws: a failing log must not change the answer to the visitor.
 */
export async function tryRecordLoginBlocked(
  db: AuditDb & Pick<Database, "select">,
  blocks: LoginBlocks,
): Promise<void> {
  const blocking = blockingRuleOf(blocks);
  if (!blocking) {
    return;
  }
  const blockStart = new Date(blocking.until.getTime() - LOGIN_RULES.blockMs);
  try {
    const [already] = await db
      .select({ id: auditEvents.id })
      .from(auditEvents)
      .where(
        and(
          eq(auditEvents.action, "login_blocked"),
          sql`${auditEvents.details} ->> 'rule' = ${blocking.rule}`,
          gte(auditEvents.occurredAt, blockStart),
        ),
      )
      .limit(1);
    if (already) {
      return;
    }
  } catch (error) {
    console.error("Reading the audit log for login_blocked failed:", describeError(error));
    return;
  }
  await tryRecordAuditEvent(db, {
    action: "login_blocked",
    outcome: "refused",
    details: { rule: blocking.rule },
  });
}
