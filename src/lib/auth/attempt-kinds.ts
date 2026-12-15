/**
 * The kinds of rows in `auth_attempts` (ADR-0005). One list, used by the database enum and the
 * code, so the two cannot drift apart.
 * - `login`: a failed sign-in attempt (or one that is still being checked, see `attempt-limiter.ts`).
 * - `password_reset`: an allowed request for a "wachtwoord vergeten" mail.
 */
export const authAttemptKinds = ["login", "password_reset"] as const;

export type AuthAttemptKind = (typeof authAttemptKinds)[number];
