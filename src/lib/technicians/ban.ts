import "server-only";

import { isAuthRetryableFetchError } from "@supabase/supabase-js";

import type { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * How long the Auth server gets to answer a change of the block. The change runs inside a database
 * transaction that holds a row lock, so a hanging Auth server must not keep that lock for long.
 */
export const AUTH_BAN_TIMEOUT_MS = 5_000;

/**
 * The Auth server did not answer in time, or the request broke off (a request cancelled by the
 * time-out of the admin client, a network error, a 502/503/504). The change may or may not have
 * been applied, so callers compensate.
 */
export class AuthTimeoutError extends Error {
  constructor() {
    super("The Auth server did not answer in time");
    this.name = "AuthTimeoutError";
  }
}

/** The Auth server did not accept the change of the block. */
export class BanFailedError extends Error {
  constructor(readonly cause: unknown) {
    super("Changing the block of the Auth account failed");
    this.name = "BanFailedError";
  }
}

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

/**
 * Pass this to `createSupabaseAdminClient` for a client that is used with `changeAuthBan` or
 * `deleteAuthAccount`: it makes the HTTP request itself stop after the same time as the race
 * below (issue #61). The race stays: it is what reports the time-out to the caller. The timer of
 * the race starts first, so it fires first and the caller sees an `AuthTimeoutError`; if the
 * cancelled request reports first, it is read as a time-out as well (see `rejectOnAuthError`).
 */
export const AUTH_BAN_CLIENT_OPTIONS = { requestTimeoutMs: AUTH_BAN_TIMEOUT_MS } as const;

/** A request that was cancelled or broke off is as ambiguous as a time-out; anything else is Auth's answer. */
function rejectOnAuthError<E extends Error>(error: unknown, refused: (cause: unknown) => E): void {
  if (!error) {
    return;
  }
  if (isAuthRetryableFetchError(error)) {
    throw new AuthTimeoutError();
  }
  throw refused(error);
}

/**
 * Sets (`"87600h"`) or lifts (`"none"`) the block of an Auth account. Idempotent: setting the same
 * value again changes nothing. Throws `BanFailedError` when Auth refuses and `AuthTimeoutError`
 * when it does not answer within `AUTH_BAN_TIMEOUT_MS`.
 */
export async function changeAuthBan(
  admin: AdminClient,
  userId: string,
  banDuration: string,
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new AuthTimeoutError()), AUTH_BAN_TIMEOUT_MS);
  });
  try {
    const { error } = await Promise.race([
      admin.auth.admin.updateUserById(userId, { ban_duration: banDuration }),
      timeout,
    ]);
    rejectOnAuthError(error, (cause) => new BanFailedError(cause));
  } finally {
    clearTimeout(timer);
  }
}

/** The Auth server did not accept the deletion of the account. */
export class AuthDeleteFailedError extends Error {
  constructor(readonly cause: unknown) {
    super("Deleting the Auth account failed");
    this.name = "AuthDeleteFailedError";
  }
}

/**
 * Deletes an Auth account, with the same time-out as `changeAuthBan`. Throws `AuthDeleteFailedError` when Auth refuses and `AuthTimeoutError` on a
 * time-out. Used after the profile was removed (the profile's foreign key to `auth.users` is `ON DELETE RESTRICT`, so the
 * account can only go once nothing refers to it).
 */
export async function deleteAuthAccount(admin: AdminClient, userId: string): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new AuthTimeoutError()), AUTH_BAN_TIMEOUT_MS);
  });
  try {
    const { error } = await Promise.race([admin.auth.admin.deleteUser(userId), timeout]);
    rejectOnAuthError(error, (cause) => new AuthDeleteFailedError(cause));
  } finally {
    clearTimeout(timer);
  }
}
