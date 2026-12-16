import "server-only";

import { eq } from "drizzle-orm";

import type { Database } from "@/db/client";
import { profiles } from "@/db/schema";
import type { createSupabaseAdminClient } from "@/lib/supabase/admin";

import { AUTH_BAN_DURATION } from "./auth-users";
import { changeAuthBan } from "./ban";

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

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
 * users are never switched off. Throws what `changeAuthBan` throws; callers treat it as best effort.
 */
export async function repairAuthBan(
  db: Pick<Database, "transaction">,
  admin: AdminClient,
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
    await changeAuthBan(admin, userId, shouldBeBanned ? AUTH_BAN_DURATION : "none");
    // Only the technician's id (a UUID), like `unblockLogin`: never a name or an address.
    console.info(
      "Block of a technician corrected:",
      JSON.stringify({ event: "auth_ban_repaired", profile: userId, blocked: shouldBeBanned }),
    );
    return "repaired";
  });
}
