import { beforeEach, describe, expect, it, vi } from "vitest";

const { checkRoleAccess } = vi.hoisted(() => ({ checkRoleAccess: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("./role-access", () => ({ checkRoleAccess }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import { invoicingMetadata, requireInvoicingAccess } from "./invoicing-access";

const user = { id: "1", role: "backoffice", fullName: "Sofie Peeters" };

beforeEach(() => checkRoleAccess.mockReset());

describe("requireInvoicingAccess", () => {
  it("lets the back office through", async () => {
    checkRoleAccess.mockResolvedValue({ kind: "allowed", user });
    await expect(requireInvoicingAccess()).resolves.toEqual({ kind: "allowed", user });
    expect(checkRoleAccess).toHaveBeenCalledWith("backoffice");
  });

  it("US-62 AC-6: answers a technician with 'niet gevonden'", async () => {
    checkRoleAccess.mockResolvedValue({ kind: "wrong-role", user: { role: "technician" } });
    await expect(requireInvoicingAccess()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("passes on that the sign-in could not be checked", async () => {
    checkRoleAccess.mockResolvedValue({ kind: "unavailable" });
    await expect(requireInvoicingAccess()).resolves.toEqual({ kind: "unavailable" });
  });

  it("US-62 AC-6: does not give a technician the title of the screen", async () => {
    checkRoleAccess.mockResolvedValue({ kind: "wrong-role", user: { role: "technician" } });
    await expect(invoicingMetadata("Prijzen")()).rejects.toThrow("NEXT_NOT_FOUND");
    checkRoleAccess.mockResolvedValue({ kind: "allowed", user });
    await expect(invoicingMetadata("Prijzen")()).resolves.toEqual({ title: "Prijzen" });
  });
});
