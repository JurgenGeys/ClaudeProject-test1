import "server-only";

import { isAuthRetryableFetchError } from "@supabase/supabase-js";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * How long a request to Auth may take before the HTTP request itself is cancelled. The change runs
 * inside a database transaction that holds a row lock, so a hanging Auth server must not keep that
 * lock for long.
 */
export const AUTH_BAN_REQUEST_TIMEOUT_MS = 5_000;

/**
 * How long the caller waits at most: a safety net for a request that does not react to its
 * cancellation. It is longer than the request limit on purpose: normally the cancelled request
 * reports first, so a compensating change never starts while the first request is still open.
 */
export const AUTH_BAN_TIMEOUT_MS = AUTH_BAN_REQUEST_TIMEOUT_MS + 1_000;

/**
 * The Auth server did not answer in time, or the request broke off (a request cancelled by the
 * time-out of the admin client, a network error, or a 500, 501, 502, 503, 504 or 520-530 response,
 * which auth-js reports as `AuthRetryableFetchError`). The change may or may not have been
 * applied, so callers compensate. `cause` is the error that ended the request, if there was one.
 */
export class AuthTimeoutError extends Error {
  constructor(cause?: unknown) {
    super("The Auth server did not answer in time", { cause });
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

/**
 * Options of the admin client that `changeAuthBan` and `deleteAuthAccount` create themselves, so a
 * caller cannot forget them: the HTTP request itself stops after `AUTH_BAN_REQUEST_TIMEOUT_MS`
 * (issue #61). The cancelled request is reported as an `AuthRetryableFetchError`, which is read as
 * a time-out (see `rejectOnAuthError`). The race below only stays as a safety net.
 */
export const AUTH_BAN_CLIENT_OPTIONS = { requestTimeoutMs: AUTH_BAN_REQUEST_TIMEOUT_MS } as const;

/** The error to log for a failure of this module: the underlying error, not our wrapper. */
export function banErrorCause(error: unknown): unknown {
  if (
    (error instanceof BanFailedError ||
      error instanceof AuthDeleteFailedError ||
      error instanceof AuthTimeoutError) &&
    error.cause !== undefined
  ) {
    return error.cause;
  }
  return error;
}

/** A request that was cancelled or broke off is as ambiguous as a time-out; anything else is Auth's answer. */
function rejectOnAuthError<E extends Error>(error: unknown, refused: (cause: unknown) => E): void {
  if (!error) {
    return;
  }
  if (isAuthRetryableFetchError(error)) {
    throw new AuthTimeoutError(error);
  }
  throw refused(error);
}

/**
 * Sets (`"87600h"`) or lifts (`"none"`) the block of an Auth account. Idempotent: setting the same
 * value again changes nothing. Throws `BanFailedError` when Auth refuses and `AuthTimeoutError`
 * when it does not answer within `AUTH_BAN_TIMEOUT_MS`.
 */
export async function changeAuthBan(userId: string, banDuration: string): Promise<void> {
  const admin = createSupabaseAdminClient(AUTH_BAN_CLIENT_OPTIONS);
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
 * Deletes an Auth account, with the same time-out as `changeAuthBan`. Throws
 * `AuthDeleteFailedError` when Auth refuses and `AuthTimeoutError` on a time-out. Used after the
 * profile was removed (the profile's foreign key to `auth.users` is `ON DELETE RESTRICT`, so the
 * account can only go once nothing refers to it).
 */
export async function deleteAuthAccount(userId: string): Promise<void> {
  const admin = createSupabaseAdminClient(AUTH_BAN_CLIENT_OPTIONS);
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
