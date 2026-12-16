import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";

// `server-only` throws outside a server bundle; stub it for unit tests.
vi.mock("server-only", () => ({}));

import { createSupabaseAdminClient, fetchWithTimeout } from "./admin";

describe("createSupabaseAdminClient", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("refuses to start without the secret key", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    expect(() => createSupabaseAdminClient()).toThrow(/SUPABASE_SECRET_KEY is not set/);
  });

  it("creates a client with only the URL and the secret key", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_test");
    expect(createSupabaseAdminClient()).toBeDefined();
  });
});

describe("fetchWithTimeout", () => {
  it("really aborts a request that takes too long (issue #61)", async () => {
    // A fetch that only ends when its signal is aborted, like a real hanging HTTP request.
    // Real timers: `AbortSignal.timeout` does not use the (fake) timers of the test runner.
    let signal: AbortSignal | null | undefined;
    const hanging = ((_input: unknown, init?: RequestInit) => {
      signal = init?.signal;
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      });
    }) as unknown as typeof fetch;
    const failure = await fetchWithTimeout(
      20,
      hanging,
    )("http://auth.test/x").catch((e: unknown) => e);
    expect(signal?.aborted).toBe(true);
    expect((failure as Error).name).toBe("TimeoutError");
  });

  it("also honours a signal that the caller passes", async () => {
    const base = vi.fn().mockResolvedValue(new Response("ok")) as unknown as typeof fetch;
    const own = new AbortController();
    await fetchWithTimeout(5_000, base)("http://auth.test/x", { signal: own.signal });
    const passed = vi.mocked(base).mock.calls[0]?.[1]?.signal;
    expect(passed?.aborted).toBe(false);
    own.abort();
    expect(passed?.aborted).toBe(true);
  });

  it("passes the request and its other options on unchanged", async () => {
    const base = vi.fn().mockResolvedValue(new Response("ok")) as unknown as typeof fetch;
    await fetchWithTimeout(5_000, base)("http://auth.test/x", { method: "PUT", body: "b" });
    expect(base).toHaveBeenCalledWith(
      "http://auth.test/x",
      expect.objectContaining({ method: "PUT", body: "b" }),
    );
  });
});

describe("createSupabaseAdminClient with a request time-out (issue #61)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  /** A global `fetch` that never answers and only ends when its signal is aborted. */
  function stubHangingFetch() {
    const signals: (AbortSignal | null | undefined)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((_input: unknown, init?: RequestInit) => {
        signals.push(init?.signal);
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        });
      }),
    );
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_test");
    return signals;
  }

  it("aborts a hanging Auth request and reports an AuthRetryableFetchError", async () => {
    const signals = stubHangingFetch();
    const admin = createSupabaseAdminClient({ requestTimeoutMs: 50 });
    const { error } = await admin.auth.admin.updateUserById(
      "00000000-0000-4000-8000-000000000001",
      { ban_duration: "none" },
    );
    expect(signals).toHaveLength(1);
    expect(signals[0]?.aborted).toBe(true);
    expect(error).toBeInstanceOf(AuthRetryableFetchError);
  });
});
