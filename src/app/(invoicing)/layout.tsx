import { Suspense, type ReactNode } from "react";

import { GateFallback } from "@/components/auth/gate-fallback";

import { InvoicingGate } from "./invoicing-gate";

/**
 * The screens of the invoicing (F1 to F5), for the back office. A route group of its own because
 * the layout of `(backoffice)` tells a technician that a page is not for them, and here a
 * technician must get "niet gevonden" (design facturatie chapter 6).
 */
export default function InvoicingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-1 flex-col">
      <Suspense fallback={<GateFallback />}>
        <InvoicingGate>{children}</InvoicingGate>
      </Suspense>
    </div>
  );
}
