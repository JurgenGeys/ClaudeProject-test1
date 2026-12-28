"use client";

import { useSyncExternalStore } from "react";

const nothingToFollow = () => () => {};

/** `false` in the HTML of the server, `true` once React has taken over the page. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    nothingToFollow,
    () => true,
    () => false,
  );
}
