import type { ReactNode } from "react";

import { RoleGate } from "@/components/auth/role-gate";

/** Pages for technicians (design T1 to T3), meant for a phone: the gate gives a narrow layout. */
export default function TechnicianLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-1 flex-col">
      {/* SPIKE: no <Suspense> around the gate, so notFound() of a page still gives status 404 (#114). */}
      <RoleGate role="technician">{children}</RoleGate>
    </div>
  );
}
