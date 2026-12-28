import type { ReactNode } from "react";

import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { SignedInShell } from "@/components/auth/signed-in-shell";
import { MainNav, type NavItem } from "@/components/main-nav";
import { requireInvoicingAccess } from "@/lib/auth/invoicing-access";

/** The second menu of the invoicing (design facturatie chapter 1). */
const INVOICING_NAV: readonly NavItem[] = [
  { href: "/invoicing", label: "Te factureren", exact: true },
  { href: "/invoicing/proposals", label: "Voorstellen" },
  { href: "/invoicing/exports", label: "Exportbestanden" },
  { href: "/invoicing/prices", label: "Prijzen" },
];

/**
 * Header and both menus around an invoicing page. Like `RoleGate` it is not the protection of
 * the page: every page calls `requireInvoicingAccess` itself (ADR-0002, rule 3).
 */
export async function InvoicingGate({ children }: { children: ReactNode }) {
  const access = await requireInvoicingAccess();
  if (access.kind === "unavailable") {
    return <AuthUnavailable />;
  }
  return (
    <SignedInShell user={access.user}>
      <div className="mb-5 border-b border-border pb-2">
        <MainNav items={INVOICING_NAV} label="Facturatie" />
      </div>
      {children}
    </SignedInShell>
  );
}
