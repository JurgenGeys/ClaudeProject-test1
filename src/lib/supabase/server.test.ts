import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Options = {
  cookieOptions: Record<string, unknown>;
  cookies: {
    setAll: (c: { name: string; value: string; options: Record<string, unknown> }[]) => void;
  };
};

const createServerClient = vi.fn<(url: string, key: string, options: Options) => object>(
  () => ({}),
);
const cookieSet = vi.hoisted(() => vi.fn());
let forwardedProto: string | null = null;
let existingCookies: { name: string; value: string }[] = [];

vi.mock("server-only", () => ({}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: (url: string, key: string, options: Options) =>
    createServerClient(url, key, options),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => existingCookies, set: cookieSet }),
  headers: async () => ({ get: () => forwardedProto }),
}));
vi.mock("next/server", () => ({ connection: async () => undefined }));

import { createSupabaseServerClient } from "./server";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubEnv("SITE_URL", "");
  createServerClient.mockClear();
  cookieSet.mockClear();
  forwardedProto = null;
  existingCookies = [];
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("createSupabaseServerClient", () => {
  it("writes HttpOnly session cookies, Secure when the visitor came over https", async () => {
    forwardedProto = "https";
    await createSupabaseServerClient();
    expect(createServerClient.mock.calls[0]?.[2].cookieOptions).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 604_800,
    });
  });

  it("does not set Secure on plain http, so local development and CI keep working", async () => {
    await createSupabaseServerClient();
    expect(createServerClient.mock.calls[0]?.[2].cookieOptions).toMatchObject({
      httpOnly: true,
      secure: false,
    });
  });

  it("is also Secure when SITE_URL is https and the request says nothing about the protocol", async () => {
    vi.stubEnv("SITE_URL", "https://planning.frisair.be");
    await createSupabaseServerClient();
    expect(createServerClient.mock.calls[0]?.[2].cookieOptions).toMatchObject({ secure: true });
  });

  it("stays without Secure for a local http SITE_URL (CI and the ZAP scan)", async () => {
    vi.stubEnv("SITE_URL", "http://localhost:3000");
    await createSupabaseServerClient();
    expect(createServerClient.mock.calls[0]?.[2].cookieOptions).toMatchObject({ secure: false });
  });

  it("writes the unchanged piece of a split session again with the new options", async () => {
    existingCookies = [
      { name: "sb-a-auth-token.0", value: "old0" },
      { name: "sb-a-auth-token.1", value: "old1" },
    ];
    await createSupabaseServerClient();
    createServerClient.mock.calls[0]?.[2].cookies.setAll([
      { name: "sb-a-auth-token.0", value: "new0", options: { httpOnly: true, maxAge: 34_560_000 } },
    ]);
    expect(cookieSet).toHaveBeenCalledWith("sb-a-auth-token.0", "new0", {
      httpOnly: true,
      maxAge: 604_800,
    });
    expect(cookieSet).toHaveBeenCalledWith("sb-a-auth-token.1", "old1", {
      httpOnly: true,
      maxAge: 604_800,
    });
  });

  it("does not bring back a piece that is removed in the same call", async () => {
    existingCookies = [
      { name: "sb-a-auth-token.0", value: "old0" },
      { name: "sb-a-auth-token.1", value: "old1" },
    ];
    await createSupabaseServerClient();
    createServerClient.mock.calls[0]?.[2].cookies.setAll([
      { name: "sb-a-auth-token.0", value: "new0", options: { maxAge: 34_560_000 } },
      { name: "sb-a-auth-token.1", value: "", options: { maxAge: 0 } },
    ]);
    expect(cookieSet).toHaveBeenCalledTimes(2);
    expect(cookieSet).toHaveBeenCalledWith("sb-a-auth-token.1", "", { maxAge: 0 });
  });

  it("limits the lifetime of the cookies it writes, but not the removal of one", async () => {
    await createSupabaseServerClient();
    createServerClient.mock.calls[0]?.[2].cookies.setAll([
      { name: "sb-a-auth-token", value: "x", options: { maxAge: 34_560_000 } },
      { name: "sb-b-auth-token", value: "", options: { maxAge: 0 } },
    ]);
    expect(cookieSet).toHaveBeenCalledWith("sb-a-auth-token", "x", { maxAge: 604_800 });
    expect(cookieSet).toHaveBeenCalledWith("sb-b-auth-token", "", { maxAge: 0 });
  });
});
