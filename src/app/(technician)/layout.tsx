import { Suspense, type ReactNode } from "react";

import { GateFallback } from "@/components/auth/gate-fallback";
import { RoleGate } from "@/components/auth/role-gate";
import { checkRoleAccess } from "@/lib/auth/role-access";

import { OfflineProvider } from "./offline-provider";
import { ServiceWorkerRegistration } from "./service-worker-registration";

/** The account comes from the session, so the phone never keeps another one's copy (US-43). */
async function SignedInOfflineProvider() {
  // Cached per request: the gate around it has already looked this up.
  const access = await checkRoleAccess("technician");
  return access.kind === "allowed" ? <OfflineProvider accountId={access.user.id} /> : null;
}

/** Pages for technicians (design T1 to T3), meant for a phone: the gate gives a narrow layout. */
export default function TechnicianLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-1 flex-col">
      <Suspense fallback={<GateFallback />}>
        <RoleGate role="technician">
          {/* Inside the gate: only registered for a signed-in technician. */}
          <ServiceWorkerRegistration />
          <SignedInOfflineProvider />
          {children}
        </RoleGate>
      </Suspense>
    </div>
  );
}
