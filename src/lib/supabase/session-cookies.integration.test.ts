// @vitest-environment node
import { createServerClient } from "@supabase/ssr";
import { describe, expect, it } from "vitest";

import { sessionCookieOptions, sessionCookiesToWrite } from "./cookie-options";

// The other tests replace `@supabase/ssr` by a stub and so only prove that we hand over the
// right options. This one uses the REAL library with an in-memory cookie store, and checks what
// ends up on the cookies it writes: HttpOnly, Secure, SameSite, Path and the 7-day lifetime, also
// when the session is split over several cookies. Only the HTTP calls to Supabase are faked.

const SEVEN_DAYS = 604_800;
// The name is derived from the first part of the host name of the Supabase URL (127.0.0.1).
const COOKIE = "sb-127-auth-token";

type Stored = { value: string; options: Record<string, unknown> };

/** A cookie store that applies `setAll` the way `server.ts` does (`sessionCookiesToWrite`). */
function createStore() {
  const cookies = new Map<string, Stored>();
  return {
    cookies,
    adapter: {
      getAll: () => [...cookies].map(([name, { value }]) => ({ name, value })),
      setAll: (toSet: { name: string; value: string; options: Record<string, unknown> }[]) => {
        const toWrite = sessionCookiesToWrite(
          toSet,
          [...cookies].map(([name, { value }]) => ({ name, value })),
        );
        for (const { name, value, options } of toWrite) {
          if (options.maxAge === 0) {
            cookies.delete(name);
          } else {
            cookies.set(name, { value, options });
          }
        }
      },
    },
  };
}

/** A Supabase Auth answer with a session; a lot of user data makes the cookie split in 3 pieces. */
function sessionResponse(accessToken: string) {
  return {
    access_token: accessToken,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: 1_900_000_000,
    refresh_token: "refresh-token-1",
    user: {
      id: "00000000-0000-4000-8000-000000000001",
      aud: "authenticated",
      email: "jan@example.be",
      app_metadata: {},
      user_metadata: { padding: "x".repeat(6000) },
      created_at: "2026-01-01T00:00:00Z",
    },
  };
}

function client(store: ReturnType<typeof createStore>, accessToken: () => string, secure: boolean) {
  const fetchStub: typeof fetch = async () =>
    new Response(JSON.stringify(sessionResponse(accessToken())), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  return createServerClient("http://127.0.0.1:54321", "sb_publishable_test", {
    cookieOptions: sessionCookieOptions(secure),
    cookies: store.adapter,
    global: { fetch: fetchStub },
  });
}

const pieces = (store: ReturnType<typeof createStore>) =>
  [...store.cookies]
    .filter(([name]) => name.startsWith(COOKIE))
    .sort(([a], [b]) => (a < b ? -1 : 1));

describe("session cookies written by the real @supabase/ssr", () => {
  it("get HttpOnly, SameSite=Lax, Path=/ and a lifetime of 7 days, on every piece of a split session", async () => {
    const store = createStore();
    const supabase = client(store, () => "a".repeat(40), true);
    const { error } = await supabase.auth.signInWithPassword({
      email: "jan@example.be",
      password: "irrelevant",
    });
    expect(error).toBeNull();

    const written = pieces(store);
    expect(written.map(([name]) => name)).toEqual([`${COOKIE}.0`, `${COOKIE}.1`, `${COOKIE}.2`]);
    for (const [name, { options }] of written) {
      expect(options, name).toMatchObject({
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: SEVEN_DAYS,
      });
    }
  });

  it("leaves Secure off on plain http and keeps the other attributes", async () => {
    const store = createStore();
    await client(store, () => "a".repeat(40), false).auth.signInWithPassword({
      email: "jan@example.be",
      password: "irrelevant",
    });
    for (const [name, { options }] of pieces(store)) {
      expect(options, name).toMatchObject({ httpOnly: true, secure: false, sameSite: "lax" });
    }
  });

  it("on a refresh where only the first piece changes, the other pieces get the new options too", async () => {
    const store = createStore();
    let token = "a".repeat(40);
    const supabase = client(store, () => token, true);
    await supabase.auth.signInWithPassword({ email: "jan@example.be", password: "irrelevant" });

    // Someone who signed in before this change: old attributes (400 days, readable by scripts).
    const before = new Map<string, string>();
    for (const [name, stored] of pieces(store)) {
      before.set(name, stored.value);
      stored.options = { path: "/", sameSite: "lax", maxAge: 34_560_000 };
    }

    token = "b".repeat(40); // same length: only the first piece changes
    const { error } = await supabase.auth.refreshSession();
    expect(error).toBeNull();

    const after = pieces(store);
    expect(after).toHaveLength(3);
    expect(after[0]?.[1].value).not.toBe(before.get(`${COOKIE}.0`));
    // The library did not hand over the pieces .1 and .2 (their value is the same) ...
    expect(after[1]?.[1].value).toBe(before.get(`${COOKIE}.1`));
    expect(after[2]?.[1].value).toBe(before.get(`${COOKIE}.2`));
    // ... but they got the new attributes anyway.
    for (const [name, { options }] of after) {
      expect(options, name).toMatchObject({ httpOnly: true, secure: true, maxAge: SEVEN_DAYS });
    }
  });

  it("signing out removes every piece", async () => {
    const store = createStore();
    const supabase = client(store, () => "a".repeat(40), true);
    await supabase.auth.signInWithPassword({ email: "jan@example.be", password: "irrelevant" });
    expect(pieces(store)).toHaveLength(3);
    await supabase.auth.signOut({ scope: "local" });
    expect(pieces(store)).toHaveLength(0);
  });
});
