import type { ReactNode } from "react";

import { RoleGate } from "@/components/auth/role-gate";

/** Pages for backoffice and the managing director (design B1 to B7), meant for a laptop. */
export default function BackofficeLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-1 flex-col">
      {/* SPIKE: no <Suspense> around the gate, so notFound() of a page still gives status 404 (#114). */}
      <RoleGate role="backoffice">{children}</RoleGate>
    </div>
  );
}
