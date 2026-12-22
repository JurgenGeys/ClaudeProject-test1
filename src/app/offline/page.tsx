import type { Metadata } from "next";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Geen verbinding" };

/**
 * The offline shell: the page the service worker shows when a page cannot be loaded (design
 * offline 8.3). It is static and holds no data: the service worker keeps a copy on the phone.
 * It does not read the address, so nothing in a link can change what it does.
 */
export default function OfflinePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-start gap-4 px-4 py-6">
      <h1 className="text-2xl font-semibold">Geen verbinding</h1>
      <p>
        Er staan nog geen taken op deze gsm. Zonder bereik kan je je taken op dit moment niet
        bekijken.
      </p>
      {/* A plain link on purpose: a full page load asks the server again. The app on the home
          screen has no reload button of its own. */}
      <Button asChild>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- see above */}
        <a href="/my-tasks">Opnieuw proberen</a>
      </Button>
    </main>
  );
}
