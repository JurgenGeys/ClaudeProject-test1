"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

import { isOfflineAllowed } from "@/lib/offline/platform";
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

/** The session ending wipes the data: a later look finds nothing, but the reason stays. */
function nextState(previous: State, copy: SavedCopy): State {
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

/**
 * The copy on the phone, kept up to date while the screen is open, and the state of the
 * connection. Everything that is shown comes from the store.
 */
export function useSavedCopy({ accountId, initialConnection }: Options) {
  const [state, setState] = useState<State>({ copy: { status: "loading" }, checkedAt: null });
  const [connection, setConnection] = useState<Connection>(initialConnection);

  useEffect(() => {
    let isActive = true;
    let stop: (() => void) | undefined;
    const show = (copy: SavedCopy) => {
      if (isActive) {
        setState((previous) => nextState(previous, copy));
      }
    };
    // Later than the effect itself: a state change directly inside it would render twice.
    const giveUp = () => void Promise.resolve().then(() => show({ status: "unavailable" }));

    if (!isOfflineAllowed()) {
      giveUp();
      return;
    }
    try {
      stop = followStore({ accountId, initialConnection, show, setConnection });
    } catch {
      giveUp();
    }
    return () => {
      isActive = false;
      stop?.();
    };
  }, [accountId, initialConnection]);

  return { ...state, connection };
}
