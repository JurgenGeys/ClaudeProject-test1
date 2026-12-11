import { beforeEach, describe, expect, it, vi } from "vitest";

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

vi.mock("server-only", () => ({}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: (url: string, key: string, options: Options) =>
    createServerClient(url, key, options),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [], set: cookieSet }),
  headers: async () => ({ get: () => forwardedProto }),
}));
vi.mock("next/server", () => ({ connection: async () => undefined }));

import { createSupabaseServerClient } from "./server";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  createServerClient.mockClear();
  forwardedProto = null;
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
