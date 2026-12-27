import "server-only";

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { checkRoleAccess, type RoleAccess } from "./role-access";

export type InvoicingAccess = Exclude<RoleAccess, { kind: "wrong-role" }>;

/**
 * The check of every page of the invoicing, for the back office only. Unlike the other pages it
 * does not tell a technician that the page is not for them: it answers "niet gevonden", the same
 * as for an address that does not exist, so nothing shows that there is something to see
 * (US-62 AC-6, design facturatie chapter 4, ADR-0010). Signed-out and inactive visitors are
 * redirected by `checkRoleAccess`.
 *
 * Server Actions do not use this: they start with `requireRole("backoffice")`.
 */
export async function requireInvoicingAccess(): Promise<InvoicingAccess> {
  const access = await checkRoleAccess("backoffice");
  if (access.kind === "wrong-role") {
    notFound();
  }
  return access;
}

/**
 * `generateMetadata` of an invoicing page. A fixed `metadata` object would put the name of the
 * screen in the browser tab of a technician who gets "niet gevonden".
 */
export function invoicingMetadata(title: string): () => Promise<Metadata> {
  return async () => {
    await requireInvoicingAccess();
    return { title };
  };
}
