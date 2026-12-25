/**
 * The clean-up on G1 (design offline 5.9): nothing of an earlier sign-in may be left on the phone
 * before somebody else can sign in. Client only.
 */
import { FINISH_SIGN_OUT_PATH } from "@/lib/auth/routes";
import { hasSignOutMarker, setSignOutMarker } from "@/lib/auth/sign-out-marker";

import { leaveSignedOutDocument } from "./leave";
import { canKeepData, withStore } from "./local-data";

export type CleanUpResult =
  /** Nothing is left: the login form may be shown. */
  | "clean"
  /** The sign-out was not completed yet: the page is being left. */
  | "leaving"
  /** Step 0 failed; the data is gone. */
  | "unfinished"
  /** Step 0 failed and the data may still be there. */
  | "not-wiped";

async function unregisterServiceWorkers(): Promise<void> {
  try {
    const registrations = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(registrations.map((registration) => registration.unregister()));
  } catch {
    // It holds no personal data; the next sign-out tries again.
  }
}

/** A database that cannot even be read holds nothing that could be shown. */
async function readSignOutFlag(): Promise<boolean> {
  try {
    return await withStore((store) => store.isSignOutPending());
  } catch {
    return false;
  }
}

/**
 * `/auth/finish-sign-out` sent the visitor here. It never navigates on, so there can be no loop.
 * The flag only goes when the marker cookie is really gone.
 */
async function finishOnLoginPage(): Promise<CleanUpResult> {
  if (canKeepData()) {
    try {
      await withStore((store) => store.wipe());
    } catch {
      return "not-wiped";
    }
  }
  if (hasSignOutMarker()) {
    return "unfinished";
  }
  if (canKeepData()) {
    try {
      await withStore((store) => store.clearSignOutPending());
    } catch {
      return "unfinished";
    }
  }
  await unregisterServiceWorkers();
  return "clean";
}

/** The flag or the cookie is left over from a sign-out that was interrupted. */
async function resumeSignOut(): Promise<CleanUpResult> {
  if (canKeepData()) {
    try {
      await withStore((store) => store.wipeForSignOut());
    } catch {
      return "not-wiped";
    }
  }
  // Without the cookie the route would do nothing.
  setSignOutMarker();
  leaveSignedOutDocument(FINISH_SIGN_OUT_PATH);
  return "leaving";
}

export async function cleanUpBeforeSignIn({
  isAfterSignOut,
  hasNoSession,
}: {
  /** `?reason=signed-out`. */
  isAfterSignOut: boolean;
  /** `false` when the server could not tell (Auth unreachable): then the copy is left alone. */
  hasNoSession: boolean;
}): Promise<CleanUpResult> {
  if (isAfterSignOut) {
    return finishOnLoginPage();
  }
  if (hasSignOutMarker() || (canKeepData() && (await readSignOutFlag()))) {
    return resumeSignOut();
  }
  if (hasNoSession && canKeepData()) {
    try {
      await withStore((store) => store.wipe());
    } catch {
      return "not-wiped";
    }
  }
  return "clean";
}
