"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { isOfflineAllowed } from "@/lib/offline/platform";

/** T1: opening it online is the moment to fetch the offline shell again (design offline 8.3). */
const REFRESH_PATH = "/my-tasks";

async function registerServiceWorker(refreshShell: boolean): Promise<void> {
  // A first installation builds the shell itself; only an existing worker is asked to refresh.
  const hadWorker = Boolean(navigator.serviceWorker.controller);
  await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  if (refreshShell && hadWorker) {
    const registration = await navigator.serviceWorker.ready;
    registration.active?.postMessage({ type: "refresh-shell" });
  }
}

/**
 * Registers the service worker for a technician on a device that may keep data. Not with
 * `next dev`: the worker serves `/_next/static` from its cache, and those files change there.
 */
export function ServiceWorkerRegistration() {
  const pathname = usePathname();

  useEffect(() => {
    if (process.env.NODE_ENV === "development") return;
    if (!("serviceWorker" in navigator) || !isOfflineAllowed()) return;
    registerServiceWorker(pathname === REFRESH_PATH).catch((error: unknown) => {
      // The app works without it; only offline use is missing. The next page tries again.
      console.warn("Service worker registration failed", error);
    });
  }, [pathname]);

  return null;
}
