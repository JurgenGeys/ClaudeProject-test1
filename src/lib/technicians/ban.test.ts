import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  AUTH_BAN_CLIENT_OPTIONS,
  AUTH_BAN_TIMEOUT_MS,
  AuthDeleteFailedError,
  AuthTimeoutError,
  BanFailedError,
  changeAuthBan,
  deleteAuthAccount,
} from "./ban";

const updateUserById = vi.fn();
const deleteUser = vi.fn();
const admin = { auth: { admin: { updateUserById, deleteUser } } } as unknown as Parameters<
  typeof changeAuthBan
>[0];

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetAllMocks();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("changeAuthBan", () => {
  it("passes the duration to Auth and clears its timer", async () => {
    updateUserById.mockResolvedValue({ error: null });
    await changeAuthBan(admin, "u1", "87600h");
    expect(updateUserById).toHaveBeenCalledExactlyOnceWith("u1", { ban_duration: "87600h" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("throws BanFailedError with the Auth error", async () => {
    const authError = new Error("nope");
    updateUserById.mockResolvedValue({ error: authError });
    const failure = await changeAuthBan(admin, "u1", "none").catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(BanFailedError);
    expect((failure as BanFailedError).cause).toBe(authError);
  });

  it("throws AuthTimeoutError when Auth does not answer in time", async () => {
    updateUserById.mockReturnValue(new Promise(() => {}));
    const result = changeAuthBan(admin, "u1", "none").catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(AUTH_BAN_TIMEOUT_MS - 1);
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(await result).toBeInstanceOf(AuthTimeoutError);
  });
});

describe("a request that Auth could not finish", () => {
  const cancelled = new AuthRetryableFetchError("The operation was aborted due to timeout", 0);

  it("reads a request cancelled by the client time-out as a time-out, so the caller compensates (issue #61)", async () => {
    updateUserById.mockResolvedValue({ error: cancelled });
    await expect(changeAuthBan(admin, "u1", "none")).rejects.toBeInstanceOf(AuthTimeoutError);
  });

  it("does the same for a gateway time-out", async () => {
    updateUserById.mockResolvedValue({ error: new AuthRetryableFetchError("Bad Gateway", 502) });
    await expect(changeAuthBan(admin, "u1", "none")).rejects.toBeInstanceOf(AuthTimeoutError);
  });

  it("still reports a refusal by Auth as a failure", async () => {
    updateUserById.mockResolvedValue({ error: new Error("user not found") });
    await expect(changeAuthBan(admin, "u1", "none")).rejects.toBeInstanceOf(BanFailedError);
  });

  it("applies the same rules when deleting an account", async () => {
    deleteUser.mockResolvedValue({ error: cancelled });
    await expect(deleteAuthAccount(admin, "u1")).rejects.toBeInstanceOf(AuthTimeoutError);
    deleteUser.mockResolvedValue({ error: new Error("nope") });
    await expect(deleteAuthAccount(admin, "u1")).rejects.toBeInstanceOf(AuthDeleteFailedError);
    deleteUser.mockResolvedValue({ error: null });
    await expect(deleteAuthAccount(admin, "u1")).resolves.toBeUndefined();
  });

  it("gives the client the same limit as the race, so the request stops when the race fires", () => {
    expect(AUTH_BAN_CLIENT_OPTIONS.requestTimeoutMs).toBe(AUTH_BAN_TIMEOUT_MS);
  });
});
