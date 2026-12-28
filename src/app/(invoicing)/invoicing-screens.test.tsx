import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireInvoicingAccess, pathname } = vi.hoisted(() => ({
  requireInvoicingAccess: vi.fn(),
  pathname: { current: "/invoicing" },
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/invoicing-access", () => ({
  requireInvoicingAccess,
  invoicingMetadata: (title: string) => async () => ({ title }),
}));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));
vi.mock("@/db/client", () => ({ getDb: () => ({}) }));
vi.mock("@/lib/invoicing/price-list", () => ({
  queryPriceList: async () => ({ rate: null, materials: [] }),
}));
vi.mock("./invoicing/prices/actions", () => ({
  savePriceVersion: vi.fn(),
  createMaterial: vi.fn(),
  updateMaterial: vi.fn(),
  deactivateMaterial: vi.fn(),
  reactivateMaterial: vi.fn(),
}));
// The real button posts to a Server Action, which cannot run in a unit test.
vi.mock("@/components/auth/sign-out-button", () => ({
  SignOutButton: () => <button>Uitloggen</button>,
}));

import { InvoicingGate } from "./invoicing-gate";
import ExportsPage from "./invoicing/exports/page";
import ToInvoicePage from "./invoicing/page";
import PricesPage from "./invoicing/prices/page";
import ProposalsPage from "./invoicing/proposals/page";

const allowed = {
  kind: "allowed",
  user: { id: "1", role: "backoffice", fullName: "Sofie Peeters" },
};

const PAGES = [
  ["Te factureren", ToInvoicePage],
  ["Voorstellen", ProposalsPage],
  ["Exportbestanden", ExportsPage],
  ["Prijzen", PricesPage],
] as const;

beforeEach(() => {
  pathname.current = "/invoicing";
  requireInvoicingAccess.mockReset().mockResolvedValue(allowed);
});

describe.each(PAGES)("the page %s", (title, Page) => {
  it("shows its heading to the back office", async () => {
    render(await Page());
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
  });

  it("shows nothing when the sign-in could not be checked", async () => {
    requireInvoicingAccess.mockResolvedValue({ kind: "unavailable" });
    expect(await Page()).toBeNull();
  });
});

describe("InvoicingGate", () => {
  it("shows the header, both menus and the page", async () => {
    pathname.current = "/invoicing/prices";
    render(await InvoicingGate({ children: <p>inhoud</p> }));

    const main = screen.getByRole("navigation", { name: "Hoofdmenu" });
    expect(within(main).getByRole("link", { name: "Facturatie" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const sub = screen.getByRole("navigation", { name: "Facturatie" });
    expect(
      within(sub)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("aria-current")]),
    ).toEqual([
      ["Te factureren", null],
      ["Voorstellen", null],
      ["Exportbestanden", null],
      ["Prijzen", "page"],
    ]);
    expect(screen.getByRole("main")).toHaveTextContent("inhoud");
  });

  it("shows no page and no menu when the sign-in could not be checked", async () => {
    requireInvoicingAccess.mockResolvedValue({ kind: "unavailable" });
    render(await InvoicingGate({ children: <p>inhoud</p> }));
    expect(screen.queryByText("inhoud")).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});
