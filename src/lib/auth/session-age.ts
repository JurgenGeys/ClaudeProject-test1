/**
 * The longest a session may live, counted from the moment of signing in (ADR-0008, decision
 * Jurgen, 17/12/2026). Not renewed by using the app or by refreshing the token: whoever signed in
 * more than 7 days ago signs in again. The only place where this duration is written down.
 */
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Whether a session has run past its maximum age. `signedInAt` is the creation time of the
 * Auth session (`auth.sessions.created_at`), read on the server, never something the browser sends.
 *
 * Exactly 7 days is still allowed; one millisecond more is not. A time in the future (clock
 * difference between servers) counts as just signed in. A time that is not a valid date counts as
 * too old here, as a last defence: `readSessionStartedAt` already returns `null` for an unreadable
 * value, which `getAuthState` answers with `unavailable` (ADR-0008, point 2) before this runs.
 */
export function isSessionTooOld(signedInAt: Date, now: Date): boolean {
  return !(now.getTime() - signedInAt.getTime() <= SESSION_MAX_AGE_MS);
}

/** The last moment a session that started at `signedInAt` is still allowed (see `isSessionTooOld`). */
export function sessionExpiresAt(signedInAt: Date): Date {
  return new Date(signedInAt.getTime() + SESSION_MAX_AGE_MS);
}
