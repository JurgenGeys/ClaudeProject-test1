import "server-only";

import { eq } from "drizzle-orm";

import type { Database } from "@/db/client";
import { profiles } from "@/db/schema";
import { recordAuditEvent } from "@/lib/audit";

import { AUTH_BAN_DURATION } from "./auth-users";
import { changeAuthBan } from "./ban";

/** What `repairAuthBan` found. */
export type BanRepairOutcome =
  /** The block of the Auth account was changed to match the profile. */
  | "repaired"
  /** Profile and Auth already agree (also after waiting for a switch-on or -off that was busy). */
  | "consistent"
  /** No profile of an accepted technician: nothing to compare with. */
  | "not-applicable";

/**
 * Brings the block of the Auth account in line with the database for one technician (issue #62).
 * The database is the truth: an active technician must not be blocked, a switched-off one must be
 * (`deactivateTechnician`, `reactivateTechnician` set both together, but a failed compensation
 * can leave them apart, and then only a new click on the same button would repair it).
 *
 * Nothing runs in the background. Whoever sees Auth's side during normal use calls this with
 * what Auth just showed (`authBanned`): a sign-in that Auth refuses with `user_banned`, or a
 * sign-in that Auth accepted for a switched-off technician. The profile is then locked
 * (`FOR UPDATE`, the same lock as switching on and off) and read again, so a switch-off or
 * switch-on that is busy at this very moment has finished first and cannot be undone by this
 * call. Only when the locked profile and Auth still disagree is the block changed.
 *
 * Only for technicians who chose their password: an invited technician has no block, and office
 * users are never switched off. `changeAuthBan` makes its own admin client with a time-out, so a
 * slow Auth server cannot hold the transaction (and its row lock) open. Throws what `changeAuthBan`
 * throws (`BanFailedError`, `AuthTimeoutError`) and what the audit log throws; callers treat it as
 * best effort. A repair writes the event `auth_ban_repaired` (ADR-0007, addition of 17/12/2026).
 * One case stays open: when Auth accepted the change and the commit then fails, there is a
 * changed block without an event; the next sign-in sees them agree. Auth cannot join our
 * transaction, so this is the closest possible.
 */
export async function repairAuthBan(
  db: Pick<Database, "transaction">,
  userId: string,
  authBanned: boolean,
): Promise<BanRepairOutcome> {
  return db.transaction(async (tx) => {
    const [profile] = await tx
      .select({
        role: profiles.role,
        isActive: profiles.isActive,
        invitePending: profiles.invitePending,
      })
      .from(profiles)
      .where(eq(profiles.id, userId))
      .for("update");
    if (!profile || profile.role !== "technician" || profile.invitePending) {
      return "not-applicable";
    }
    const shouldBeBanned = !profile.isActive;
    if (shouldBeBanned === authBanned) {
      return "consistent";
    }
    // The event goes first, in this transaction, like `deactivateTechnician` (ADR-0007, addition
    // to the build, point 9): when writing it fails, Auth is never touched; when Auth refuses,
    // the transaction rolls back and so does the event. No actor: a sign-in attempt set this off,
    // possibly an anonymous one. Only the id of the technician and the direction.
    await recordAuditEvent(tx, {
      action: "auth_ban_repaired",
      outcome: "success",
      objectId: userId,
      details: { direction: shouldBeBanned ? "blocked" : "unblocked" },
    });
    await changeAuthBan(userId, shouldBeBanned ? AUTH_BAN_DURATION : "none");
    // Only the technician's id (a UUID), like `unblockLogin`: never a name or an address.
    console.info(
      "Block of a technician corrected:",
      JSON.stringify({ event: "auth_ban_repaired", profile: userId, blocked: shouldBeBanned }),
    );
    return "repaired";
  });
}
