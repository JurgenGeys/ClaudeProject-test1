"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import { GateFallback } from "@/components/auth/gate-fallback";
import { ConnectionBar } from "@/components/offline/connection-bar";
import { useSavedCopy, type SavedCopy } from "@/components/offline/use-saved-copy";
import { getCompanyName } from "@/lib/company";
import type { OfflineSnapshot } from "@/lib/offline/schemas";

import { OfflineTask } from "./offline-task";
import { OfflineTaskList } from "./offline-task-list";
import { LIST_HASH, parseShellRoute, type ShellRoute } from "./routes";
import { NoCopy, NothingSaved, NotSaved, SessionExpired } from "./shell-messages";

function subscribeToHash(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function useHash(): string {
  return useSyncExternalStore(
    subscribeToHash,
    () => window.location.hash,
    () => "",
  );
}

/** After a navigation within the shell the focus goes to the new screen; not on opening it. */
function useFocusOnNavigation(hash: string) {
  const ref = useRef<HTMLElement>(null);
  const previous = useRef<string | null>(null);
  useEffect(() => {
    if (previous.current !== null && previous.current !== hash) {
      window.scrollTo(0, 0);
      ref.current?.querySelector<HTMLElement>("[data-route-focus]")?.focus();
    }
    previous.current = hash;
  }, [hash]);
  return ref;
}

/** The screen that the address asks for, out of the saved copy. */
function Screen({
  route,
  snapshot,
  isConnected,
}: {
  route: ShellRoute;
  snapshot: OfflineSnapshot;
  isConnected: boolean;
}) {
  // "Vandaag" is the day of the last update (A40), not the day on which the copy is read.
  const today = new Date(`${snapshot.today}T12:00:00Z`);
  if (route.screen === "list" || route.screen === "done") {
    return (
      <OfflineTaskList
        snapshot={snapshot}
        today={today}
        isDone={route.screen === "done"}
        isConnected={isConnected}
      />
    );
  }
  const task =
    route.screen === "task" ? snapshot.tasks.find((t) => t.number === route.number) : undefined;
  if (task) {
    return <OfflineTask task={task} today={today} isConnected={isConnected} />;
  }
  return (
    <NotSaved
      title={
        route.screen === "task"
          ? "Deze taak is niet beschikbaar zonder verbinding."
          : "Niet beschikbaar zonder verbinding"
      }
      explanation="Op deze gsm staan enkel je taken van vandaag en je opgepikte taken. Probeer opnieuw als je weer bereik hebt."
      page={route.screen === "task" ? `/my-tasks/${route.number}` : "/my-tasks"}
      isConnected={isConnected}
    >
      <p className="mt-3">
        <a
          href={isConnected ? "/my-tasks" : LIST_HASH}
          className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
        >
          Terug naar mijn taken
        </a>
      </p>
    </NotSaved>
  );
}

function Content({
  copy,
  route,
  isConnected,
}: {
  copy: Exclude<SavedCopy, { status: "loading" | "unavailable" | "signing-out" }>;
  route: ShellRoute;
  isConnected: boolean;
}) {
  if (copy.status === "expired" || copy.status === "empty") {
    return (
      <>
        <h1 className="text-2xl font-semibold tracking-tight">Mijn taken</h1>
        {copy.status === "expired" ? <SessionExpired /> : <NothingSaved />}
      </>
    );
  }
  return <Screen route={route} snapshot={copy.snapshot} isConnected={isConnected} />;
}

/** The header of the technician's pages, with the company name as the way back. */
function ShellHeader({ href, userName }: { href: string; userName?: string }) {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex min-h-14 w-full max-w-md items-center justify-between gap-x-6 px-4">
        <a
          href={href}
          className="min-w-0 truncate rounded-md font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {getCompanyName() ?? "Planning"}
        </a>
        <span className="text-sm text-muted-foreground">{userName}</span>
      </div>
    </header>
  );
}

/**
 * The offline shell (design offline 8.3): T1 and T2 of the technician, read only, out of the copy
 * on the phone. It takes nothing from the address but the screen after the `#`, so a link from
 * outside cannot change or wipe anything.
 */
export function OfflineShell() {
  const hash = useHash();
  const { copy, checkedAt, connection } = useSavedCopy({ initialConnection: "offline" });
  const mainRef = useFocusOnNavigation(hash);

  if (copy.status === "loading") {
    // This is also the page as it is served: with a way to the app if the store never answers.
    return (
      <>
        <ShellHeader href="/my-tasks" />
        <GateFallback />
      </>
    );
  }
  if (copy.status === "unavailable" || copy.status === "signing-out") {
    return <NoCopy />;
  }
  const snapshot = copy.status === "ready" ? copy.snapshot : null;
  const isConnected = connection === "ok";
  return (
    <>
      <ShellHeader href={isConnected ? "/my-tasks" : LIST_HASH} userName={snapshot?.account.name} />
      <main ref={mainRef} className="mx-auto w-full max-w-md flex-1 px-4 py-6">
        <ConnectionBar
          connection={connection}
          syncedAt={snapshot?.syncedAt}
          now={checkedAt}
          companyPhone={snapshot?.companyPhone}
        />
        <Content copy={copy} route={parseShellRoute(hash)} isConnected={isConnected} />
      </main>
    </>
  );
}
