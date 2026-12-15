import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireRole = vi.fn();
vi.mock("@/lib/auth/session", () => ({
  requireRole: (...args: unknown[]) => requireRole(...args),
}));
const getDb = vi.fn();
vi.mock("@/db/client", () => ({ getDb: () => getDb() }));

import { findActiveProfileName, listAssignableTechnicians, listTechnicians } from "./queries";

beforeEach(() => {
  vi.resetAllMocks();
});

describe("listTechnicians", () => {
  it("checks the backoffice role first and does not read anything for anyone else", async () => {
    requireRole.mockRejectedValue(new Error("forbidden"));
    await expect(listTechnicians()).rejects.toThrow("forbidden");
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(getDb).not.toHaveBeenCalled();
  });
});

describe("listAssignableTechnicians", () => {
  it("checks the backoffice role first and does not read anything for anyone else", async () => {
    requireRole.mockRejectedValue(new Error("forbidden"));
    await expect(listAssignableTechnicians()).rejects.toThrow("forbidden");
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(getDb).not.toHaveBeenCalled();
  });
});

describe("findActiveProfileName", () => {
  it("checks the backoffice role first and does not read anything for anyone else", async () => {
    requireRole.mockRejectedValue(new Error("forbidden"));
    await expect(findActiveProfileName("11111111-1111-4111-8111-111111111111")).rejects.toThrow(
      "forbidden",
    );
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(getDb).not.toHaveBeenCalled();
  });

  it.each([undefined, "", "kevin@frisair.be", "abc", "11111111-1111-4111-8111-11111111111"])(
    "gives null without a query for %j, which is not an id",
    async (value) => {
      requireRole.mockResolvedValue({});
      expect(await findActiveProfileName(value)).toBeNull();
      expect(getDb).not.toHaveBeenCalled();
    },
  );

  it("gives the name of the profile, or null when there is none", async () => {
    requireRole.mockResolvedValue({});
    const rows = vi.fn();
    getDb.mockReturnValue({ select: () => ({ from: () => ({ where: rows }) }) });
    rows.mockResolvedValueOnce([{ fullName: "Kevin Wouters" }]);
    expect(await findActiveProfileName("11111111-1111-4111-8111-111111111111")).toBe(
      "Kevin Wouters",
    );
    rows.mockResolvedValueOnce([]);
    expect(await findActiveProfileName("11111111-1111-4111-8111-111111111111")).toBeNull();
  });
});
