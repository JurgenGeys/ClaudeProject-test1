"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { cleanUpBeforeSignIn, type CleanUpResult } from "@/lib/offline/sign-out/clean-up";
import { isTechnicianDocument, leaveSignedOutDocument } from "@/lib/offline/sign-out/leave";

import { LoginReadyContext } from "./login-ready";
import { SafariReminder } from "./safari-reminder";
import { SignOutNotFinished } from "./sign-out-not-finished";

/**
 * Runs while the server HTML is parsed, so the form is blocked before it even exists and long before
 * React is there. Without JavaScript it never runs: then there is no copy on the phone to wipe.
 */
const BLOCK_WHILE_PARSING = 'document.currentScript.parentElement.setAttribute("inert","")';

const subscribeToNothing = () => () => undefined;

/** `true` in the server HTML and while React takes it over. A script rendered later never runs. */
function useIsServerHtml(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => false,
    () => true,
  );
}

type Props = {
  isAfterSignOut: boolean;
  hasNoSession: boolean;
  companyPhone?: string;
  /** The login form. */
  children: ReactNode;
};

/**
 * The clean-up step of G1 (design offline 5.9): the login form is on the page, but it can only be
 * used once nothing of an earlier sign-in is left on this phone.
 */
export function LocalDataGuard({ isAfterSignOut, hasNoSession, companyPhone, children }: Props) {
  const [result, setResult] = useState<CleanUpResult | "checking">("checking");
  const formArea = useRef<HTMLDivElement>(null);
  const isServerHtml = useIsServerHtml();

  // Before the browser paints: without server HTML (a navigation in the app) no script ran.
  useLayoutEffect(() => {
    const area = formArea.current;
    area?.setAttribute("inert", "");
    // Reached without a page load, the memory still holds the pages of the technician.
    if (isTechnicianDocument()) {
      leaveSignedOutDocument(`${window.location.pathname}${window.location.search}`);
      return;
    }
    let isActive = true;
    void cleanUpBeforeSignIn({ isAfterSignOut, hasNoSession }).then((outcome) => {
      if (!isActive) {
        return;
      }
      if (outcome === "clean") {
        area?.removeAttribute("inert");
      }
      setResult(outcome);
    });
    return () => {
      isActive = false;
    };
  }, [isAfterSignOut, hasNoSession]);

  // Only the step after signing out, which never navigates.
  const retry = () =>
    void cleanUpBeforeSignIn({ isAfterSignOut: true, hasNoSession }).then(setResult);

  if (result === "unfinished" || result === "not-wiped") {
    return (
      <SignOutNotFinished
        isWiped={result === "unfinished"}
        companyPhone={companyPhone}
        onRetry={retry}
      />
    );
  }
  const isReady = result === "clean";
  return (
    <div className="flex flex-col">
      {isReady && isAfterSignOut ? (
        <p
          role="status"
          className="mt-6 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900"
        >
          Je bent uitgelogd. Er staan geen taken of klantgegevens meer op deze gsm.
          <SafariReminder />
        </p>
      ) : null}
      {/* The script sets `inert` itself, which React does not know about. */}
      <div ref={formArea} className="peer inert:opacity-50" suppressHydrationWarning>
        {isServerHtml ? <script dangerouslySetInnerHTML={{ __html: BLOCK_WHILE_PARSING }} /> : null}
        <LoginReadyContext value={isReady}>{children}</LoginReadyContext>
      </div>
      {/* Only shown while the form above is blocked, so never without JavaScript. */}
      {isReady ? null : (
        <div
          role="status"
          className="order-first mt-6 hidden rounded-lg border border-border bg-card p-4 text-center peer-inert:block"
        >
          <p className="font-semibold">Even geduld…</p>
          <p className="mt-2 text-sm text-slate-600">
            We kijken of er nog gegevens van een vorige aanmelding op deze gsm staan.
          </p>
        </div>
      )}
    </div>
  );
}
