"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { isOfflineAllowed } from "@/lib/offline/platform";
import { createIndexedDbDatabase } from "@/lib/offline/store/indexed-db";
import { createOfflineStore } from "@/lib/offline/store/offline-store";
import { requestSync } from "@/lib/offline/sync/request-sync";
import { startSyncSchedule } from "@/lib/offline/sync/schedule-sync";

/**
 * Keeps the copy on the phone of the signed-in technician up to date (design offline 8.6), on a
 * device that may keep data. It shows nothing: online, the pages show what the server says.
 */
export function OfflineProvider({ accountId }: { accountId: string }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!isOfflineAllowed()) return;
    const store = createOfflineStore(createIndexedDbDatabase());
    const stop = startSyncSchedule(store, accountId);
    return () => {
      stop();
      store.close();
    };
  }, [accountId]);

  // Opening a page of the technician. After the effect above, which listens for the request.
  useEffect(() => {
    requestSync();
  }, [pathname, accountId]);

  return null;
}
