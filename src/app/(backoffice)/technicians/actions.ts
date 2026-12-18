"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getDb } from "@/db/client";
import { profiles } from "@/db/schema";
import { recordAccessDenied, recordAuditEvent, tryRecordAuditEvent } from "@/lib/audit";
import { authFailureMessage } from "@/lib/auth/action-errors";
import { clearFailedLoginsOfAccount } from "@/lib/auth/attempt-limiter";
import { LOGIN_MESSAGES } from "@/lib/auth/messages";
import { AuthError, requireRole } from "@/lib/auth/session";
import { getInviteRedirectUrl } from "@/lib/site-url";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseCredentialsClient } from "@/lib/supabase/credentials";
import {
  banErrorCause,
  AuthTimeoutError,
  changeAuthBan,
  deleteAuthAccount,
} from "@/lib/technicians/ban";
import {
  AUTH_BAN_DURATION,
  INVITED_BY_APP_KEY,
  findAuthUserByEmail,
} from "@/lib/technicians/auth-users";
import { deactivateTechnicianProfile, type DeactivateOutcome } from "@/lib/technicians/deactivate";
import { revokeInvitationProfile, type RevokeOutcome } from "@/lib/technicians/revoke";
import { TECHNICIAN_ACTION_MESSAGES } from "@/lib/technicians/messages";
import { reactivateTechnicianProfile, type ReactivateOutcome } from "@/lib/technicians/reactivate";
import { TECHNICIAN_MESSAGES } from "@/lib/validation/messages";
import { accountEmails, readAuthEmails } from "@/lib/technicians/login-blocks";
import {
  technicianIdSchema,
  technicianSchema,
  unblockLoginSchema,
} from "@/lib/validation/technician";
import { describeError } from "@/lib/describe-error";

export type TechnicianFieldErrors = { fullName?: string; email?: string };

/**
 * Result of the actions of B7 (design chapter 6). `values` echoes what was typed, so the
 * dialog keeps it after a refused attempt.
 */
export type TechnicianActionState =
  | null
  | { ok: true; message: string }
  | {
      ok: false;
      fieldErrors: TechnicianFieldErrors;
      formError?: string;
      values?: { fullName: string; email: string };
      /** Set when switching off was refused because of open tasks: how many there are. */
      openTasks?: number;
    };

const PATH = "/technicians";

function refused(formError: string, values?: { fullName: string; email: string }) {
  return { ok: false as const, fieldErrors: {}, formError, ...(values ? { values } : {}) };
}

type InviteFailure = "exists" | "rate-limit" | "invalid-email" | "technical";

/** Sorts the error of `inviteUserByEmail` into what the screen needs to say. */
function classifyInviteError(error: { code?: string; status?: number }): InviteFailure {
  if (error.code === "email_exists" || error.code === "user_already_exists") {
    return "exists";
  }
  if (
    error.code === "over_email_send_rate_limit" ||
    error.code === "over_request_rate_limit" ||
    error.status === 429
  ) {
    return "rate-limit";
  }
  if (error.code === "email_address_invalid") {
    return "invalid-email";
  }
  return "technical";
}

/**
 * Invites a technician (design B7, "Technieker toevoegen"). Order of the steps:
 * 1. `requireRole("backoffice")`, then Zod validation on the server.
 * 2. A profile with this e-mail address (any role) refuses the invitation: no second
 *    account, and a backoffice address can never become a technician.
 * 3. An Auth account with this address but without a profile is only reused when this
 *    application created it itself (marker `invited_by_app` in `app_metadata`, which only the
 *    admin API can set), i.e. an interrupted earlier invitation. Any other account, for
 *    example one that somebody registered by themselves, is refused as a duplicate and gets
 *    no role and no mail.
 * 4. Supabase Auth creates the user and sends the mail (`inviteUserByEmail`, secret key). For
 *    a new user the marker is set right after, with the admin API.
 * 5. The profile (role technician, `invite_pending`) is inserted. When that fails the Auth
 *    user is removed again, so no half-finished invitation stays behind; if that fails too,
 *    inviting again repairs it (the marker lets step 3 reuse the account, step 4 resends the
 *    mail, step 5 inserts).
 * The profile cannot come first: its primary key is the Auth user id.
 */
export async function inviteTechnician(
  _previous: TechnicianActionState,
  formData: FormData,
): Promise<TechnicianActionState> {
  let actorId: string;
  try {
    actorId = (await requireRole("backoffice")).id;
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "inviteTechnician",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }

  const raw = {
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
  };
  const parsed = technicianSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: TechnicianFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if ((field === "fullName" || field === "email") && !fieldErrors[field]) {
        fieldErrors[field] = issue.message;
      }
    }
    return { ok: false, fieldErrors, values: raw };
  }
  const { fullName, email } = parsed.data;
  const values = { fullName, email };
  const duplicate = {
    ok: false as const,
    fieldErrors: { email: TECHNICIAN_MESSAGES.emailExists },
    values,
  };

  try {
    const db = getDb();
    const [existing] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(sql`lower(${profiles.email})`, email))
      .limit(1);
    if (existing) {
      return duplicate;
    }

    const existingAuth = await findAuthUserByEmail(db, email);
    if (existingAuth && !existingAuth.invitedByApp) {
      return duplicate;
    }

    const admin = createSupabaseAdminClient();
    if (existingAuth) {
      // `auth.users.email` and `profiles.email` can differ (a user can change his own Auth
      // address), so look at the account id: an account that has a profile is somebody's
      // account (maybe a switched-off technician, whose block must stay) and is a duplicate.
      const [owner] = await db
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.id, existingAuth.id))
        .limit(1);
      if (owner) {
        return duplicate;
      }
      // A revoked invitation (BT-07c) leaves the account blocked when deleting it failed: lift
      // that block, or the new link would not work.
      await changeAuthBan(existingAuth.id, "none");
    }
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      // From the SITE_URL setting, never from the request (host header injection).
      redirectTo: getInviteRedirectUrl(),
    });
    if (error || !data.user) {
      const failure = error ? classifyInviteError(error) : "technical";
      if (failure === "exists") {
        return duplicate;
      }
      if (failure === "invalid-email") {
        return { ok: false, fieldErrors: { email: TECHNICIAN_MESSAGES.emailInvalid }, values };
      }
      if (failure === "rate-limit") {
        return refused(TECHNICIAN_ACTION_MESSAGES.tooManyMails, values);
      }
      console.error("Inviting a technician failed:", error ? describeError(error) : "no user");
      return refused(LOGIN_MESSAGES.technicalProblem, values);
    }

    const userId = data.user.id;
    if (existingAuth && existingAuth.id !== userId) {
      // Not the account we looked at (it was deleted in the meantime, issue #66): Supabase has
      // created a new one and sent a mail. Add nothing, but mark the new account so that a
      // later invitation can reuse it instead of being blocked by it.
      console.error("Inviting a technician returned another Auth user than expected.");
      await markInvitedAccountOrRemove(admin, userId);
      return refused(LOGIN_MESSAGES.technicalProblem, values);
    }
    if (!existingAuth) {
      if (!(await markInvitedAccountOrRemove(admin, userId))) {
        return refused(LOGIN_MESSAGES.technicalProblem, values);
      }
    }
    let inserted: { id: string }[];
    try {
      inserted = await db
        .insert(profiles)
        .values({ id: userId, fullName, email, role: "technician", invitePending: true })
        .onConflictDoNothing()
        .returning({ id: profiles.id });
    } catch (insertError) {
      console.error(
        "Saving the profile of an invited technician failed:",
        describeError(insertError),
      );
      // Undo the Auth user (and with it the mail link) so nothing half-finished remains.
      await removeAuthUserAgain(userId);
      return refused(LOGIN_MESSAGES.technicalProblem, values);
    }
    if (inserted.length === 0) {
      // Someone else added the same address a moment ago. Their profile stays; nothing is removed.
      return duplicate;
    }
    // The invitation lives at Supabase Auth and has been sent: the event follows it, and a failure
    // of the log only goes to the server log (ADR-0007), the user is not told the invitation failed.
    await tryRecordAuditEvent(db, {
      action: "technician_invited",
      outcome: "success",
      actorId,
      objectId: userId,
    });
  } catch (error) {
    console.error("Inviting a technician failed unexpectedly:", describeError(error));
    return refused(LOGIN_MESSAGES.technicalProblem, values);
  }

  revalidatePath(PATH);
  return { ok: true, message: TECHNICIAN_ACTION_MESSAGES.invited(email) };
}

/**
 * Sends the invitation again to a technician who has not chosen a password yet (design B7,
 * "Uitnodiging opnieuw versturen"). Takes the id of the technician from a hidden field and
 * reads everything else from the database: the e-mail address is never taken from the form.
 */
export async function resendInvite(
  _previous: TechnicianActionState,
  formData: FormData,
): Promise<TechnicianActionState> {
  let actorId: string;
  try {
    actorId = (await requireRole("backoffice")).id;
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "resendInvite",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }

  const id = technicianIdSchema.safeParse(formData.get("id"));
  if (!id.success) {
    return refused(TECHNICIAN_ACTION_MESSAGES.notFound);
  }

  try {
    const profile = await getDb().query.profiles.findFirst({ where: eq(profiles.id, id.data) });
    if (!profile || profile.role !== "technician") {
      return refused(TECHNICIAN_ACTION_MESSAGES.notFound);
    }
    if (!profile.isActive) {
      return refused(TECHNICIAN_ACTION_MESSAGES.disabled(profile.fullName));
    }
    if (!profile.invitePending) {
      return refused(TECHNICIAN_ACTION_MESSAGES.alreadyAccepted(profile.fullName));
    }

    const redirectTo = getInviteRedirectUrl();
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.auth.admin.inviteUserByEmail(profile.email, {
      redirectTo,
    });
    if (!error && data?.user && data.user.id !== profile.id) {
      // The Auth account was deleted after the profile was read (the invitation was revoked by
      // somebody else, issue #66), so Supabase created a new one and sent a mail. The technician
      // no longer exists: mark the new account so that a new invitation for this address is not
      // blocked by it, and tell the user the technician is gone.
      console.error(
        `Resending an invitation returned another Auth user for technician ${profile.id}.`,
      );
      await markInvitedAccountOrRemove(admin, data.user.id);
      revalidatePath(PATH);
      return refused(TECHNICIAN_ACTION_MESSAGES.notFound);
    }
    if (error) {
      const failure = classifyInviteError(error);
      if (failure === "rate-limit") {
        return refused(TECHNICIAN_ACTION_MESSAGES.tooManyMails);
      }
      if (failure !== "exists") {
        console.error("Resending an invitation failed:", describeError(error));
        return refused(LOGIN_MESSAGES.technicalProblem);
      }

      // The first link was already opened, so Supabase sees a confirmed address and sends no
      // invitation any more. The technician still has no password (`invite_pending`), so he gets
      // Supabase's own mail for a one-time link of the type `recovery`. `/auth/confirm` accepts
      // it for a pending technician, and it leads to the same "Wachtwoord instellen" page.
      // `admin.generateLink` would give a link too, but we would have to send the mail ourselves.
      const { error: recoveryError } =
        await createSupabaseCredentialsClient().auth.resetPasswordForEmail(profile.email, {
          redirectTo,
        });
      if (recoveryError) {
        if (classifyInviteError(recoveryError) === "rate-limit") {
          return refused(TECHNICIAN_ACTION_MESSAGES.tooManyMails);
        }
        console.error("Resending an invitation by recovery failed:", describeError(recoveryError));
        return refused(LOGIN_MESSAGES.technicalProblem);
      }
    }

    await tryRecordAuditEvent(getDb(), {
      action: "invitation_resent",
      outcome: "success",
      actorId,
      objectId: profile.id,
    });
    revalidatePath(PATH);
    return { ok: true, message: TECHNICIAN_ACTION_MESSAGES.resent(profile.email) };
  } catch (error) {
    console.error("Resending an invitation failed unexpectedly:", describeError(error));
    return refused(LOGIN_MESSAGES.technicalProblem);
  }
}

/**
 * Marks an Auth account that Supabase just created for an invitation as created by this
 * application (`INVITED_BY_APP_KEY`), so it can be reused later. When marking fails the account
 * is removed again: an account without the marker would block the address for good. Failures
 * are only logged. Returns whether the account is marked.
 */
async function markInvitedAccountOrRemove(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  userId: string,
): Promise<boolean> {
  const { error: markError } = await admin.auth.admin.updateUserById(userId, {
    app_metadata: { [INVITED_BY_APP_KEY]: true },
  });
  if (!markError) {
    return true;
  }
  console.error("Marking an invited Auth user failed:", describeError(markError));
  await removeAuthUserAgain(userId);
  return false;
}

/**
 * Deletes an Auth account that an invitation created but that must not stay (clean-up). It goes
 * through `deleteAuthAccount`, so the HTTP request has the same time-out as every other change of
 * an account (issue #61) and a hanging Auth server cannot hold up the invitation. Never throws:
 * a failure is only logged, as the kind of error (no address).
 */
async function removeAuthUserAgain(userId: string): Promise<void> {
  try {
    await deleteAuthAccount(userId);
  } catch (error) {
    console.error("Removing the Auth user again failed:", describeError(banErrorCause(error)));
  }
}

/**
 * Best-effort change of the block (compensation after a failed commit, and repair inside the transaction). A failure is
 * only logged, with the technician id (a UUID, no e-mail address or name) so the account can be
 * found; the user gets the message he would have got anyway.
 */
async function tryChangeBan(technicianId: string, banDuration: string, what: string) {
  try {
    await changeAuthBan(technicianId, banDuration);
  } catch (error) {
    console.error(`${what} for technician ${technicianId}:`, describeError(banErrorCause(error)));
  }
}

/**
 * Switches a technician off (design B7, "Uitschakelen"; BT-07). The technician comes from a
 * hidden field (id only); the name and the state are read from the database.
 *
 * One database transaction does everything that must not be separated:
 * 1. `deactivateTechnicianProfile` locks the profile, refuses when there are open tasks
 *    (Toegewezen or Opgepikt; the same count as B7 shows) and otherwise sets `is_active = false`
 *    and `deactivated_at = now()`.
 * 2. Still inside the transaction, the Auth account is blocked (`ban_duration`), so the technician
 *    gets no new session, cannot refresh an existing one and gets the general message when
 *    signing in. If that fails the transaction is rolled back: the technician is either fully
 *    switched off or not at all. If the commit itself fails after the block was set, the block is
 *    lifted again (best effort; a block without `is_active = false` only matters until the next
 *    attempt, which sets both again).
 * When the technician is already switched off (for example after an ambiguous commit), the block is
 * set again in step 2's place, also inside the transaction while the lock is held; a failure is only
 * logged.
 * Should the block and `is_active` still end up apart (a failed compensation), the next sign-in
 * of that technician corrects the block (`repairAuthBan`, issue #62).
 * Existing sessions: `requireRole` reads `is_active` at every request, so a signed-in technician
 * is refused at once and sent to `/auth/inactive`; the block stops the session from being
 * refreshed afterwards. Tokens cannot be revoked by user id with the admin API, only by the
 * token of the session itself, which the server does not have.
 */
export async function deactivateTechnician(
  _previous: TechnicianActionState,
  formData: FormData,
): Promise<TechnicianActionState> {
  let actorId: string;
  try {
    actorId = (await requireRole("backoffice")).id;
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "deactivateTechnician",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }

  const id = technicianIdSchema.safeParse(formData.get("id"));
  if (!id.success) {
    return refused(TECHNICIAN_ACTION_MESSAGES.notFound);
  }

  let banned = false;
  let outcome: DeactivateOutcome;
  try {
    outcome = await getDb().transaction(async (tx) => {
      const result = await deactivateTechnicianProfile(tx, id.data);
      if (result.kind === "deactivated") {
        // In the same transaction, before the block: when the event cannot be written, the
        // transaction fails and Auth is never touched. When the block fails, the transaction
        // (and so the event) is rolled back (ADR-0007: a change in our own database and its
        // event stand or fall together).
        await recordAuditEvent(tx, {
          action: "technician_deactivated",
          outcome: "success",
          actorId,
          objectId: id.data,
        });
        await changeAuthBan(id.data, AUTH_BAN_DURATION);
        banned = true;
      } else if (result.kind === "already-disabled") {
        // Also repairs an ambiguous commit: the database says switched off, so make sure Auth
        // agrees. Inside the transaction, so the row lock is still held and a concurrent switch-on
        // cannot interleave. A failure is only logged and never fails the action.
        await tryChangeBan(
          id.data,
          AUTH_BAN_DURATION,
          "Repairing the block of a switched-off technician failed",
        );
      }
      return result;
    });
  } catch (error) {
    // After a time-out the block may have been applied anyway, so it is undone as well.
    if (banned || error instanceof AuthTimeoutError) {
      // The block was set but the commit failed: undo the block as well.
      await tryChangeBan(id.data, "none", "Lifting the block after a failed switch-off failed");
    }
    console.error(
      `Switching off technician ${id.data} failed:`,
      describeError(banErrorCause(error)),
    );
    return refused(LOGIN_MESSAGES.technicalProblem);
  }

  switch (outcome.kind) {
    case "not-found":
      return refused(TECHNICIAN_ACTION_MESSAGES.notFound);
    case "already-disabled":
      return refused(TECHNICIAN_ACTION_MESSAGES.alreadyDisabled(outcome.fullName));
    case "invited":
      return refused(TECHNICIAN_ACTION_MESSAGES.notAccepted(outcome.fullName));
    case "open-tasks":
      return {
        ok: false,
        fieldErrors: {},
        formError: `${TECHNICIAN_ACTION_MESSAGES.cannotDeactivate} ${TECHNICIAN_ACTION_MESSAGES.hasOpenTasks(outcome.fullName, outcome.openTasks)}`,
        openTasks: outcome.openTasks,
      };
    case "deactivated":
      revalidatePath(PATH);
      return { ok: true, message: TECHNICIAN_ACTION_MESSAGES.deactivated(outcome.fullName) };
  }
}

/**
 * Switches a technician on again (design B7, "Opnieuw activeren"; P3, BT-07b). Mirror image of
 * `deactivateTechnician`: the technician comes from a hidden field (id only), and one database
 * transaction does everything that must not be separated:
 * 1. `reactivateTechnicianProfile` locks the profile, refuses anything but a switched-off
 *    technician and otherwise sets `is_active = true` and `deactivated_at = null`.
 * 2. Still inside the transaction, the block of the Auth account is lifted (`ban_duration: "none"`).
 *    If that fails the transaction is rolled back: the technician is either fully switched on or
 *    not at all. If the commit itself fails after the block was lifted, the block is set again
 *    (best effort; `requireRole` refuses a profile with `is_active = false` anyway).
 * When the technician is already active (for example after an ambiguous commit), the block is lifted
 * in step 2's place, also inside the transaction while the lock is held; a failure is only logged.
 * The old password stays valid and no invitation is sent. Sessions that were ended stay ended: the
 * technician signs in again. Tasks are not assigned back.
 */
export async function reactivateTechnician(
  _previous: TechnicianActionState,
  formData: FormData,
): Promise<TechnicianActionState> {
  let actorId: string;
  try {
    actorId = (await requireRole("backoffice")).id;
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "reactivateTechnician",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }

  const id = technicianIdSchema.safeParse(formData.get("id"));
  if (!id.success) {
    return refused(TECHNICIAN_ACTION_MESSAGES.notFound);
  }

  let unbanned = false;
  let outcome: ReactivateOutcome;
  try {
    outcome = await getDb().transaction(async (tx) => {
      const result = await reactivateTechnicianProfile(tx, id.data);
      if (result.kind === "reactivated") {
        // In the same transaction, before the block is lifted (see `deactivateTechnician`): a
        // failing event rolls the switch-on back without touching Auth.
        await recordAuditEvent(tx, {
          action: "technician_reactivated",
          outcome: "success",
          actorId,
          objectId: id.data,
        });
        await changeAuthBan(id.data, "none");
        unbanned = true;
      } else if (result.kind === "already-active") {
        // Also repairs an ambiguous commit: the database says active, so make sure Auth agrees.
        // Inside the transaction (row lock still held); a failure is only logged.
        await tryChangeBan(id.data, "none", "Repairing the block of an active technician failed");
      }
      return result;
    });
  } catch (error) {
    // After a time-out the block may have been lifted anyway, so it is set again as well.
    if (unbanned || error instanceof AuthTimeoutError) {
      // The block was lifted but the commit failed: set the block again.
      await tryChangeBan(
        id.data,
        AUTH_BAN_DURATION,
        "Blocking the account again after a failed switch-on failed",
      );
    }
    console.error(
      `Switching on technician ${id.data} failed:`,
      describeError(banErrorCause(error)),
    );
    return refused(LOGIN_MESSAGES.technicalProblem);
  }

  switch (outcome.kind) {
    case "not-found":
      return refused(TECHNICIAN_ACTION_MESSAGES.notFound);
    case "already-active":
      return refused(TECHNICIAN_ACTION_MESSAGES.alreadyActive(outcome.fullName));
    case "invited":
      return refused(TECHNICIAN_ACTION_MESSAGES.notDisabled(outcome.fullName));
    case "reactivated":
      revalidatePath(PATH);
      return { ok: true, message: TECHNICIAN_ACTION_MESSAGES.reactivated(outcome.fullName) };
  }
}

/** Deletes the Auth account of a revoked invitation; a failure is only logged, with the id. */
async function deleteAccountQuietly(technicianId: string) {
  try {
    await deleteAuthAccount(technicianId);
  } catch (error) {
    console.error(
      `Deleting the Auth account of revoked technician ${technicianId} failed (it stays blocked):`,
      describeError(banErrorCause(error)),
    );
  }
}

/**
 * Revokes the invitation of a technician who has not accepted it (design B7, "Uitnodiging
 * intrekken"; BT-07c). The technician comes from a hidden field (id only). Afterwards the link in
 * the mail does not work any more and he is gone from the list.
 *
 * Order, and why: `profiles.id` has a foreign key to `auth.users` with `ON DELETE RESTRICT`, so the
 * Auth account can only be deleted after the profile is gone, and the profile row lock of this
 * transaction would block Auth's own delete if it ran inside. So:
 * 1. One transaction: `revokeInvitationProfile` locks the profile (`FOR UPDATE`), refuses anything
 *    but a technician with `invite_pending`, refuses when rows refer to him, and deletes the
 *    profile.
 * 2. Still inside the transaction the Auth account is blocked (`ban_duration`, with a time-out).
 *    That is what makes the link unusable, also when step 3 fails. If it fails, the transaction
 *    rolls back: the invitation is either revoked or not. If an error comes after the block was
 *    set (commit failure, Auth time-out), the profile is read again: still there means rolled
 *    back, so the block is lifted (best effort); gone means the commit did succeed, so the block
 *    stays and the Auth account is deleted as in step 3. If that read fails, the block stays.
 * 3. After the commit the Auth account is deleted (with time-out). If that fails it is only
 *    logged, with the id: the account stays blocked and has no profile, so the link and any
 *    session are useless, and inviting the same address again reuses and unblocks it
 *    (`inviteTechnician`).
 */
export async function revokeInvitation(
  _previous: TechnicianActionState,
  formData: FormData,
): Promise<TechnicianActionState> {
  let actorId: string;
  try {
    actorId = (await requireRole("backoffice")).id;
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "revokeInvitation",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }

  const id = technicianIdSchema.safeParse(formData.get("id"));
  if (!id.success) {
    return refused(TECHNICIAN_ACTION_MESSAGES.notFound);
  }

  let banned = false;
  let revokedName: string | undefined;
  let outcome: RevokeOutcome;
  try {
    outcome = await getDb().transaction(async (tx) => {
      const result = await revokeInvitationProfile(tx, id.data);
      if (result.kind === "revoked") {
        revokedName = result.fullName;
        // In the same transaction as the removal of the profile, before the block: a committed
        // revoke always has its event (also after an ambiguous commit), a rolled-back one has
        // none, and a failing event never touches Auth.
        await recordAuditEvent(tx, {
          action: "invitation_revoked",
          outcome: "success",
          actorId,
          objectId: id.data,
        });
        await changeAuthBan(id.data, AUTH_BAN_DURATION);
        banned = true;
      }
      return result;
    });
  } catch (error) {
    console.error(
      `Revoking the invitation of technician ${id.data} failed:`,
      describeError(banErrorCause(error)),
    );
    if (!banned && !(error instanceof AuthTimeoutError)) {
      return refused(LOGIN_MESSAGES.technicalProblem);
    }
    // The block may be set, and the commit may have succeeded even though we got an error
    // (ambiguous commit). Look at the profile before deciding what to do with the block.
    let profileStillThere: boolean;
    try {
      profileStillThere = Boolean(
        await getDb().query.profiles.findFirst({ where: eq(profiles.id, id.data) }),
      );
    } catch (readError) {
      // Unknown state: leave the block (the link stays dead, and revoking again repairs it).
      console.error(
        `Reading the profile of technician ${id.data} after a failed revoke failed:`,
        describeError(readError),
      );
      return refused(LOGIN_MESSAGES.technicalProblem);
    }
    if (profileStillThere) {
      // Rolled back: the invitation stays, so the account must work again.
      await tryChangeBan(id.data, "none", "Lifting the block after a failed revoke failed");
      return refused(LOGIN_MESSAGES.technicalProblem);
    }
    // The profile is gone: the revoke happened. Keep the block and finish the job.
    await deleteAccountQuietly(id.data);
    revalidatePath(PATH);
    return {
      ok: true,
      message: revokedName
        ? TECHNICIAN_ACTION_MESSAGES.revoked(revokedName)
        : TECHNICIAN_ACTION_MESSAGES.revokedGeneric,
    };
  }

  switch (outcome.kind) {
    case "not-found":
      return refused(TECHNICIAN_ACTION_MESSAGES.notFound);
    case "not-pending":
      return refused(TECHNICIAN_ACTION_MESSAGES.notPending(outcome.fullName));
    case "has-records":
      return refused(TECHNICIAN_ACTION_MESSAGES.hasRecords(outcome.fullName));
    case "revoked":
      await deleteAccountQuietly(id.data);
      revalidatePath(PATH);
      return { ok: true, message: TECHNICIAN_ACTION_MESSAGES.revoked(outcome.fullName) };
  }
}

/**
 * Lifts the block on signing in of one account (design B7, "Blokkering opheffen"; ADR-0005, BT-22).
 * Order of the steps:
 * 1. `requireRole("backoffice")`, then Zod: only a `profileId` (K10, never a typed address).
 * 2. The profile must exist and be active with a password chosen, technician or backoffice
 *    colleague. An unknown id, a switched-off account and an open invitation all give the same
 *    answer ("niet (meer) actief"), so the action says nothing about which ids or addresses exist.
 * 3. The failed sign-in attempts of that account are removed, from every IP address, for the
 *    address of the profile and the one in Supabase Auth, which can differ (issue #141). It is
 *    the same function that clears them after a new password (`clearFailedLoginsOfAccount`), so
 *    the sign-in and this action cannot disagree. Only `kind = login` goes (decision Jurgen,
 *    15/12/2026): the requests for a "wachtwoord vergeten" mail stay, and so do the rows of other
 *    accounts. A block per IP address is not lifted as such (K11), but the rows of this account
 *    on that IP address do go, so when the account had attempts there, that block can end as
 *    well (follow-up issue #144).
 * 4. The audit event `login_unblocked` with the id of the user who lifted it and the id of the
 *    profile (UUIDs; never an e-mail address or an IP address), in the same transaction as step 3.
 * 5. `revalidatePath` and a redirect to `/technicians?unblocked=<profileId>`: the page looks up
 *    the name itself and shows the confirmation. Idempotent: when the block ended by itself in
 *    the meantime nothing is removed and the answer is the same.
 */
export async function unblockLogin(
  _previous: TechnicianActionState,
  formData: FormData,
): Promise<TechnicianActionState> {
  let actorId: string;
  try {
    actorId = (await requireRole("backoffice")).id;
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "unblockLogin",
        requiredRole: "backoffice",
      });
      return refused(authFailureMessage(error));
    }
    throw error;
  }

  const parsed = unblockLoginSchema.safeParse({ profileId: formData.get("profileId") });
  if (!parsed.success) {
    return refused(TECHNICIAN_ACTION_MESSAGES.notActive);
  }
  const { profileId } = parsed.data;

  try {
    const db = getDb();
    const [profile] = await db
      .select({
        email: profiles.email,
        isActive: profiles.isActive,
        invitePending: profiles.invitePending,
      })
      .from(profiles)
      .where(eq(profiles.id, profileId))
      .limit(1);
    if (!profile || !profile.isActive || profile.invitePending) {
      return refused(TECHNICIAN_ACTION_MESSAGES.notActive);
    }
    const authEmails = await readAuthEmails(db, [profileId]);
    // The change and its event are saved together (ADR-0007): no block lifted without a trace.
    await db.transaction(async (tx) => {
      await clearFailedLoginsOfAccount(accountEmails(profile.email, authEmails.get(profileId)), tx);
      await recordAuditEvent(tx, {
        action: "login_unblocked",
        outcome: "success",
        actorId,
        objectId: profileId,
      });
    });
  } catch (error) {
    console.error(`Lifting the sign-in block of ${profileId} failed:`, describeError(error));
    return refused(LOGIN_MESSAGES.technicalProblem);
  }

  revalidatePath(PATH);
  // `redirect()` throws, so it is outside the try/catch above.
  redirect(`${PATH}?unblocked=${profileId}`);
}
