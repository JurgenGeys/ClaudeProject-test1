"use client";

import { useEffect, useState, type ReactNode } from "react";

import { cleanUpBeforeSignIn, type CleanUpResult } from "@/lib/offline/sign-out/clean-up";
import { isTechnicianDocument, leaveSignedOutDocument } from "@/lib/offline/sign-out/leave";

import { SafariReminder } from "./safari-reminder";
import { SignOutNotFinished } from "./sign-out-not-finished";

type Props = {
  isAfterSignOut: boolean;
  hasNoSession: boolean;
  companyPhone?: string;
  /** The login form. */
  children: ReactNode;
};

/**
 * The clean-up step of G1 (design offline 5.9): the login form only appears once nothing of an
 * earlier sign-in is left on this phone.
 */
export function LocalDataGuard({ isAfterSignOut, hasNoSession, companyPhone, children }: Props) {
  const [result, setResult] = useState<CleanUpResult | "checking">("checking");

  useEffect(() => {
    // Reached without a page load, the memory still holds the pages of the technician.
    if (isTechnicianDocument()) {
      leaveSignedOutDocument(`${window.location.pathname}${window.location.search}`);
      return;
    }
    let isActive = true;
    void cleanUpBeforeSignIn({ isAfterSignOut, hasNoSession }).then((outcome) => {
      if (isActive) {
        setResult(outcome);
      }
    });
    return () => {
      isActive = false;
    };
  }, [isAfterSignOut, hasNoSession]);

  // Only the step after signing out, which never navigates.
  const retry = () =>
    void cleanUpBeforeSignIn({ isAfterSignOut: true, hasNoSession }).then(setResult);

  if (result === "checking" || result === "leaving") {
    return (
      <div role="status" className="mt-6 rounded-lg border border-border bg-card p-6 text-center">
        <p className="font-semibold">Even geduld…</p>
        <p className="mt-2 text-sm text-slate-600">
          We kijken of er nog gegevens van een vorige aanmelding op deze gsm staan.
        </p>
      </div>
    );
  }
  if (result === "unfinished" || result === "not-wiped") {
    return (
      <SignOutNotFinished
        isWiped={result === "unfinished"}
        companyPhone={companyPhone}
        onRetry={retry}
      />
    );
  }
  return (
    <>
      {isAfterSignOut ? (
        <p
          role="status"
          className="mt-6 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900"
        >
          Je bent uitgelogd. Er staan geen taken of klantgegevens meer op deze gsm.
          <SafariReminder />
        </p>
      ) : null}
      {children}
    </>
  );
}
