import { getDb } from "@/db/client";
import { invoicingMetadata, requireInvoicingAccess } from "@/lib/auth/invoicing-access";
import { queryPriceList } from "@/lib/invoicing/price-list";
import { earliestPriceDate } from "@/lib/invoicing/start-date";
import { brusselsDayKey } from "@/lib/time/format";

import { PriceListScreen } from "./price-list-screen";

export const generateMetadata = invoicingMetadata("Prijzen");

/** F1: the hourly rate and the materials (design facturatie). */
export default async function PricesPage() {
  const access = await requireInvoicingAccess();
  // Without a checked sign-in the layout shows the message.
  if (access.kind !== "allowed") {
    return null;
  }
  const now = new Date();
  const today = brusselsDayKey(now);
  const earliest = earliestPriceDate(now);
  const { rate, materials } = await queryPriceList(getDb(), today);
  // A new price starts today, or on the start of the invoicing when that is still to come.
  const defaultValidFrom = earliest > today ? earliest : today;
  return <PriceListScreen rate={rate} materials={materials} defaultValidFrom={defaultValidFrom} />;
}
