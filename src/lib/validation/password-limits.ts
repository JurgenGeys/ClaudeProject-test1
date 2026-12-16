/**
 * Minimum length from the design (G2: "Minstens 8 tekens"). Supabase itself only asks for 6 by
 * default; `minimum_password_length` in supabase/config.toml and the dashboard of every
 * Supabase project must equal this (README, test `auth-config.test.ts`). In its own file so
 * the message in `messages.ts` can use it without an import cycle with `password.ts`.
 */
export const PASSWORD_MIN_LENGTH = 8;
