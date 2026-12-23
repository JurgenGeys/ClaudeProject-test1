import type { Metadata } from "next";
import Link from "next/link";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { checkRoleAccess } from "@/lib/auth/role-access";
import { getDepot } from "@/lib/planning/depot";
import { DEPOT_SETTINGS_MESSAGES } from "@/lib/planning/labels";
import { listTechnicianStartTimes } from "@/lib/planning/start-times";

import { DepotForm } from "./depot-form";
import { StartTimesForm } from "./start-times-form";

export const metadata: Metadata = { title: "Depot en startuur" };

/** B9: the address of the depot and the default start time of every technician. */
export default async function DepotSettingsPage() {
  // Every page checks the role itself (ADR-0002, rule 3); the layout only handles the display.
  const access = await checkRoleAccess("backoffice");
  if (access.kind !== "allowed") {
    return null; // The layout shows the "not for you" or "unavailable" message.
  }
  const [depot, technicians] = await Promise.all([getDepot(), listTechnicianStartTimes()]);

  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* Becomes "← Kalender" when the calendar exists (BT-K04). */}
      <Link href="/tasks" className="text-sm underline-offset-4 hover:underline">
        ← Taken
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Depot en startuur</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        De kalender en automatisch plannen rekenen hiermee de ritten van en naar het depot.
      </p>

      {depot ? null : (
        <Alert role="status" className="mt-4 border-amber-300 bg-amber-50">
          <AlertDescription className="text-amber-900">
            {DEPOT_SETTINGS_MESSAGES.noDepot}
          </AlertDescription>
        </Alert>
      )}

      <div className="mt-6 space-y-6">
        <DepotForm depot={depot} />
        {technicians.length > 0 ? (
          <StartTimesForm technicians={technicians} />
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-card px-6 py-10 text-center">
            <p className="font-medium">{DEPOT_SETTINGS_MESSAGES.noTechnicians}</p>
            <Link href="/technicians" className="mt-2 inline-block underline underline-offset-4">
              {DEPOT_SETTINGS_MESSAGES.toTechnicians}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
