import "server-only";

import { createClient } from "@supabase/supabase-js";

import { getSupabaseUrl } from "./env";

/** Options of `createSupabaseAdminClient`. */
export type AdminClientOptions = {
  /**
   * Cancels every request to Auth that takes longer than this (an `AbortSignal` on the `fetch`
   * call, so the HTTP request really stops, unlike a `Promise.race`). Without it the requests
   * have no time limit of their own. Auth then reports a `AuthRetryableFetchError`.
   */
  requestTimeoutMs?: number;
};

/**
 * Supabase client with the secret key, which bypasses all Row Level Security. Only for
 * Auth administration on the server (inviting, banning and creating users). Never import
 * this from client code and never put the key in a `NEXT_PUBLIC_` variable (ADR-0002, rule 5).
 */
export function createSupabaseAdminClient(options: AdminClientOptions = {}) {
  const url = getSupabaseUrl();
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error(
      "SUPABASE_SECRET_KEY is not set. Copy .env.example to .env.local and fill in the secret key.",
    );
  }

  const { requestTimeoutMs } = options;
  return createClient(url, secretKey, {
    // A server-side admin client has no user session to keep or refresh.
    auth: { autoRefreshToken: false, persistSession: false },
    ...(requestTimeoutMs === undefined
      ? {}
      : { global: { fetch: fetchWithTimeout(requestTimeoutMs) } }),
  });
}

/** `fetch` that cancels the request after `timeoutMs`, on top of any signal the caller passes. */
export function fetchWithTimeout(timeoutMs: number, baseFetch: typeof fetch = fetch): typeof fetch {
  return (input, init) => {
    const timeout = AbortSignal.timeout(timeoutMs);
    const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
    return baseFetch(input, { ...init, signal });
  };
}
