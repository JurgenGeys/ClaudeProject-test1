import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const createSupabaseAdminClient = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: (...args: unknown[]) => createSupabaseAdminClient(...args),
}));

import {
  AUTH_BAN_CLIENT_OPTIONS,
  AUTH_BAN_REQUEST_TIMEOUT_MS,
  AUTH_BAN_TIMEOUT_MS,
  AuthDeleteFailedError,
  AuthTimeoutError,
  BanFailedError,
  banErrorCause,
  changeAuthBan,
  deleteAuthAccount,
} from "./ban";

const updateUserById = vi.fn();
const deleteUser = vi.fn();
const admin = { auth: { admin: { updateUserById, deleteUser } } };

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetAllMocks();
  createSupabaseAdminClient.mockReturnValue(admin);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("changeAuthBan", () => {
  it("passes the duration to Auth and clears its timer", async () => {
    updateUserById.mockResolvedValue({ error: null });
    await changeAuthBan("u1", "87600h");
    expect(createSupabaseAdminClient).toHaveBeenCalledExactlyOnceWith(AUTH_BAN_CLIENT_OPTIONS);
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith("u1", { ban_duration: "87600h" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("throws BanFailedError with the Auth error", async () => {
    const authError = new Error("nope");
    updateUserById.mockResolvedValue({ error: authError });
    const failure = await changeAuthBan("u1", "none").catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(BanFailedError);
    expect((failure as BanFailedError).cause).toBe(authError);
  });

  it("throws AuthTimeoutError when Auth does not answer in time", async () => {
    updateUserById.mockReturnValue(new Promise(() => {}));
    const result = changeAuthBan("u1", "none").catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(AUTH_BAN_TIMEOUT_MS - 1);
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(await result).toBeInstanceOf(AuthTimeoutError);
  });

  it("creates its own client with the request time-out, also when deleting", async () => {
    deleteUser.mockResolvedValue({ error: null });
    await deleteAuthAccount("u1");
    expect(createSupabaseAdminClient).toHaveBeenCalledExactlyOnceWith(AUTH_BAN_CLIENT_OPTIONS);
  });
});

describe("a request that Auth could not finish", () => {
  const cancelled = new AuthRetryableFetchError("The operation was aborted due to timeout", 0);

  it("reads a request cancelled by the client time-out as a time-out, so the caller compensates (issue #61)", async () => {
    updateUserById.mockResolvedValue({ error: cancelled });
    await expect(changeAuthBan("u1", "none")).rejects.toBeInstanceOf(AuthTimeoutError);
  });

  it("does the same for a gateway time-out", async () => {
    updateUserById.mockResolvedValue({ error: new AuthRetryableFetchError("Bad Gateway", 502) });
    await expect(changeAuthBan("u1", "none")).rejects.toBeInstanceOf(AuthTimeoutError);
  });

  it("still reports a refusal by Auth as a failure", async () => {
    updateUserById.mockResolvedValue({ error: new Error("user not found") });
    await expect(changeAuthBan("u1", "none")).rejects.toBeInstanceOf(BanFailedError);
  });

  it("applies the same rules when deleting an account", async () => {
    deleteUser.mockResolvedValue({ error: cancelled });
    await expect(deleteAuthAccount("u1")).rejects.toBeInstanceOf(AuthTimeoutError);
    deleteUser.mockResolvedValue({ error: new Error("nope") });
    await expect(deleteAuthAccount("u1")).rejects.toBeInstanceOf(AuthDeleteFailedError);
    deleteUser.mockResolvedValue({ error: null });
    await expect(deleteAuthAccount("u1")).resolves.toBeUndefined();
  });

  it("keeps the cancelled request's error as the cause, so the logs show what happened", async () => {
    updateUserById.mockResolvedValue({ error: cancelled });
    const failure = await changeAuthBan("u1", "none").catch((e: unknown) => e);
    expect((failure as AuthTimeoutError).cause).toBe(cancelled);
    expect(banErrorCause(failure)).toBe(cancelled);
    expect(banErrorCause(new AuthTimeoutError())).toBeInstanceOf(AuthTimeoutError);
    const other = new Error("x");
    expect(banErrorCause(other)).toBe(other);
  });

  it("cancels the request before the caller gives up, so a compensation never overlaps it", async () => {
    expect(AUTH_BAN_CLIENT_OPTIONS.requestTimeoutMs).toBe(AUTH_BAN_REQUEST_TIMEOUT_MS);
    expect(AUTH_BAN_REQUEST_TIMEOUT_MS).toBeLessThan(AUTH_BAN_TIMEOUT_MS);

    // A request that ends the way a cancelled one does: at the request limit, with a retryable error.
    let requestOpen = false;
    updateUserById.mockImplementation(() => {
      requestOpen = true;
      return new Promise((resolve) =>
        setTimeout(() => {
          requestOpen = false;
          resolve({ error: new AuthRetryableFetchError("aborted", 0) });
        }, AUTH_BAN_REQUEST_TIMEOUT_MS),
      );
    });
    const result = changeAuthBan("u1", "none").catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(AUTH_BAN_REQUEST_TIMEOUT_MS);
    const failure = await result;
    expect(failure).toBeInstanceOf(AuthTimeoutError);
    expect(requestOpen).toBe(false);
  });
});
