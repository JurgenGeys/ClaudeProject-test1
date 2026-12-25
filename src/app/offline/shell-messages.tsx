import type { ReactNode } from "react";

import { SafariReminder } from "@/components/offline/safari-reminder";
import { Button } from "@/components/ui/button";

/** A plain link on purpose: a full page load asks the server again. */
export function PageLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button asChild className="mt-4 h-11 px-5">
      <a href={href}>{children}</a>
    </Button>
  );
}

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-6 rounded-lg border border-slate-300 bg-card px-6 py-8 text-center">
      <h2 data-route-focus tabIndex={-1} className="font-semibold outline-none">
        {title}
      </h2>
      {children}
    </div>
  );
}

/**
 * Something that is not saved on the phone (US-40 AC-4). Once there is a connection again, the
 * message makes way for a link to the real page.
 */
export function NotSaved({
  title,
  explanation,
  page,
  isConnected,
  children,
}: {
  title: string;
  explanation: string;
  /** The page with a connection. */
  page: string;
  isConnected: boolean;
  children?: ReactNode;
}) {
  return (
    <Box title={isConnected ? "Je bent weer online." : title}>
      {isConnected ? (
        <PageLink href={page}>Openen</PageLink>
      ) : (
        <p className="mt-2 text-sm text-slate-600">{explanation}</p>
      )}
      {children}
    </Box>
  );
}

/** Nothing has been saved on this phone yet (US-40 AC-5). */
export function NothingSaved() {
  return (
    <Box title="Er staan nog geen taken op deze gsm.">
      <p className="mt-2 text-sm text-slate-600">
        Open de app een keer met verbinding, dan kan je je taken van vandaag ook zonder bereik
        bekijken.
      </p>
      <PageLink href="/my-tasks">Opnieuw proberen</PageLink>
    </Box>
  );
}

export function SessionExpired() {
  return (
    <Box title="Je sessie is verlopen. Meld je opnieuw aan.">
      <PageLink href="/my-tasks">Opnieuw proberen</PageLink>
    </Box>
  );
}

/** After signing out without a connection (design offline 5.8). No name: it is wiped. */
export function SignedOut() {
  return (
    <>
      <h1 data-route-focus tabIndex={-1} className="text-2xl font-semibold tracking-tight">
        Je bent uitgelogd.
      </h1>
      <p className="mt-2 text-slate-700">
        Er staan geen taken of klantgegevens meer op deze gsm. Aanmelden kan zodra je weer
        verbinding hebt.
        <SafariReminder />
      </p>
    </>
  );
}

/** Nothing may be shown: this device keeps no data. */
export function NoCopy() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-start px-4 py-6">
      <h1 className="text-2xl font-semibold">Geen verbinding</h1>
      <p className="mt-4">Zonder bereik kan je je taken op dit moment niet bekijken.</p>
      {/* The app on the home screen has no reload button of its own. */}
      <PageLink href="/my-tasks">Opnieuw proberen</PageLink>
    </main>
  );
}
