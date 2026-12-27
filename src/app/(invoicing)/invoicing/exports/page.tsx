import { invoicingMetadata, requireInvoicingAccess } from "@/lib/auth/invoicing-access";

import { UpcomingScreen } from "../upcoming-screen";

export const generateMetadata = invoicingMetadata("Exportbestanden");

export default async function ExportsPage() {
  const access = await requireInvoicingAccess();
  // Without a checked sign-in the layout shows the message.
  return access.kind === "allowed" ? <UpcomingScreen title="Exportbestanden" /> : null;
}
