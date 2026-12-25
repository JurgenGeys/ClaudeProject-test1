"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

import { SIGNED_OUT_SHELL_PATH } from "@/lib/auth/routes";
import { hasSignOutMarker } from "@/lib/auth/sign-out-marker";
import { isOfflineAllowed } from "@/lib/offline/platform";
import { hidePage, isCurrentDocument } from "@/lib/offline/sign-out/leave";
import { leaveEndedSession } from "@/lib/offline/sign-out/leave-ended-session";
import { finishSignOut } from "@/lib/offline/sign-out/sign-out";
import { watchSignOut } from "@/lib/offline/sign-out/watch";
import { createIndexedDbDatabase } from "@/lib/offline/store/indexed-db";
import { createOfflineStore, type ReadResult } from "@/lib/offline/store/offline-store";
import { requestSync } from "@/lib/offline/sync/request-sync";
import { startSyncSchedule } from "@/lib/offline/sync/schedule-sync";
import type { SyncResult } from "@/lib/offline/sync/sync-snapshot";

import type { Connection } from "./connection-bar";

export type SavedCopy =
  | ReadResult
  | { status: "loading" }
  /** This device keeps nothing (US-48), or its storage cannot be used. */
  | { status: "unavailable" };

type State = { copy: SavedCopy; checkedAt: Date | null };

type Options = {
  /** The signed-in account. The offline shell does not know it and takes it from the copy. */
  accountId?: string;
  /** The offline shell is shown because a page could not be loaded. */
  initialConnection: "ok" | "offline";
};

/**
 * The session ending wipes the data: a later look finds nothing, but the reason stays. Signing out
 * is never undone by a read that was still on its way.
 */
function nextState(previous: State, copy: SavedCopy): State {
  if (previous.copy.status === "signing-out") {
    return previous;
  }
  const isStillExpired = previous.copy.status === "expired" && copy.status === "empty";
  return { copy: isStillExpired ? previous.copy : copy, checkedAt: new Date() };
}

/** Whether there is a connection, judged by what the updates report (design offline 8.6). */
function connectionAfter(result: SyncResult, initial: Options["initialConnection"]) {
  return (previous: Connection): Connection => {
    if (result === "updated") {
      return "ok";
    }
    if (result !== "failed") {
      return previous;
    }
    // In the shell the page itself is missing: that stays "offline".
    return navigator.onLine && initial === "ok" ? "failed" : "offline";
  };
}

type Follow = Options & {
  show: (copy: SavedCopy) => void;
  setConnection: Dispatch<SetStateAction<Connection>>;
};

/** Reads the store and keeps it up to date. Returns the function that stops all of it. */
function followStore({ accountId, initialConnection, show, setConnection }: Follow): () => void {
  let isStopped = false;
  let stop: (() => void) | undefined;
  const store = createOfflineStore(createIndexedDbDatabase());
  const unavailable = () => show({ status: "unavailable" });
  const read = () => store.read({ now: new Date(), accountId });
  const schedule = (account: string) =>
    startSyncSchedule(store, account, {
      onCheck: show,
      onEnded: (reason) => void leaveEndedSession(reason),
      onSync: (result) => {
        setConnection(connectionAfter(result, initialConnection));
        read().then(show).catch(unavailable);
      },
    });
  const goOffline = () => setConnection("offline");
  window.addEventListener("offline", goOffline);

  // At once when the account is known, so that a request for an update is heard.
  if (accountId) {
    stop = schedule(accountId);
  }
  read()
    .then((copy) => {
      show(copy);
      if (!isStopped && !accountId && copy.status === "ready") {
        stop = schedule(copy.snapshot.account.id);
        requestSync();
      }
    })
    .catch(unavailable);

  return () => {
    isStopped = true;
    window.removeEventListener("offline", goOffline);
    stop?.();
    store.close();
  };
}

/** A read of the store that says the session is over also means: leave this screen. */
function showAndLeaveWhenExpired(show: (copy: SavedCopy) => void) {
  return (copy: SavedCopy) => {
    show(copy);
    if (copy.status === "expired") {
      void leaveEndedSession("expired_on_phone");
    }
  };
}

/**
 * Follows the store for as long as nobody signs out, on this tab or elsewhere. Returns the function
 * that stops all of it.
 */
function followUntilSignOut({ accountId, initialConnection, show, setConnection }: Follow) {
  let stop: (() => void) | undefined;
  let isStopped = false;
  const stopFollowing = () => {
    isStopped = true;
    stop?.();
    stop = undefined;
  };
  // Later than the effect itself: a state change directly inside it would render twice.
  const showLater = (copy: SavedCopy) => void Promise.resolve().then(() => show(copy));
  const signOutHere = () => {
    stopFollowing();
    showLater({ status: "signing-out" });
  };
  // Before the store: these listeners go first, and also count on a device that keeps nothing.
  const stopWatching = watchSignOut({ onMarker: signOutHere, onElsewhere: stopFollowing });

  if (hasSignOutMarker()) {
    signOutHere();
  } else if (!isOfflineAllowed()) {
    showLater({ status: "unavailable" });
  } else {
    try {
      const stopStore = followStore({
        accountId,
        initialConnection,
        show: showAndLeaveWhenExpired(show),
        setConnection,
      });
      if (isStopped) {
        stopStore();
      } else {
        stop = stopStore;
      }
    } catch {
      showLater({ status: "unavailable" });
    }
  }
  return () => {
    stopWatching();
    stopFollowing();
  };
}

/** How often the screen "Je bent uitgelogd" looks whether the server can be reached again. */
export const FINISH_RETRY_INTERVAL_MS = 5000;

/**
 * Completes a sign-out that this screen came across, again when the connection is back. A phone can
 * say "online" before the network works, so it also tries every few seconds.
 * `isWiped` is `null` as long as that is not known.
 */
function useFinishSignOut(isSigningOut: boolean, isOnlinePage: boolean) {
  const [isWiped, setIsWiped] = useState<boolean | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isSigningOut) {
      return;
    }
    // A page with a connection shows what the server said before: that goes first.
    if (isOnlinePage && !isCurrentDocument(SIGNED_OUT_SHELL_PATH)) {
      hidePage();
    }
    const finish = () => void finishSignOut().then((result) => setIsWiped(result.isWiped));
    finish();
    window.addEventListener("online", finish);
    const timer = setInterval(finish, FINISH_RETRY_INTERVAL_MS);
    return () => {
      window.removeEventListener("online", finish);
      clearInterval(timer);
    };
  }, [isSigningOut, isOnlinePage, attempt]);

  return { isWiped, retry: () => setAttempt((previous) => previous + 1) };
}

/**
 * The copy on the phone, kept up to date while the screen is open, and the state of the
 * connection. Everything that is shown comes from the store.
 */
export function useSavedCopy({ accountId, initialConnection }: Options) {
  const [state, setState] = useState<State>({ copy: { status: "loading" }, checkedAt: null });
  const [connection, setConnection] = useState<Connection>(initialConnection);

  useEffect(() => {
    let isActive = true;
    const show = (copy: SavedCopy) => {
      if (isActive) {
        setState((previous) => nextState(previous, copy));
      }
    };
    const stop = followUntilSignOut({ accountId, initialConnection, show, setConnection });
    return () => {
      isActive = false;
      stop();
    };
  }, [accountId, initialConnection]);

  const signOut = useFinishSignOut(state.copy.status === "signing-out", Boolean(accountId));
  return { ...state, connection, signOut };
}
